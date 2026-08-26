import { readFile, readdir, stat } from 'node:fs/promises'
import { relative, resolve } from 'node:path'
import * as ts from 'typescript'

export type FrontendAstNode = {
  id: string
  kind: 'element' | 'fragment' | 'text'
  name: string
  props: Record<string, string | true>
  children: FrontendAstNode[]
  text?: string
  file: string
  line: number
  column: number
  sourceOffset: { start: number; end: number }
}

export type FrontendFileMap = { file: string; language: 'tsx' | 'jsx' | 'ts' | 'js'; roots: FrontendAstNode[] }
export type FrontendMap = { root: string; files: FrontendFileMap[]; generatedAt: string }
export type AstDiff = { added: FrontendAstNode[]; removed: FrontendAstNode[]; changed: Array<{ before: FrontendAstNode; after: FrontendAstNode; changes: string[] }> }

const sourceExtensions = new Set(['.tsx', '.jsx', '.ts', '.js'])
const ignoredDirectories = new Set(['node_modules', '.git', '.next', 'dist', 'build', 'coverage'])

export async function mapFrontendPath(inputPath: string): Promise<FrontendMap> {
  const root = resolve(inputPath)
  const files = await collectFiles(root)
  const maps = await Promise.all(files.map((file) => mapFrontendFile(file, root)))
  return { root, files: maps.filter((file) => file.roots.length > 0), generatedAt: new Date().toISOString() }
}

export async function mapFrontendFile(filePath: string, root: string): Promise<FrontendFileMap> {
  const sourceText = await readFile(filePath, 'utf8')
  const extension = filePath.slice(filePath.lastIndexOf('.')).toLowerCase()
  const language = extension.slice(1) as FrontendFileMap['language']
  const scriptKind = extension === '.tsx' ? ts.ScriptKind.TSX : extension === '.jsx' ? ts.ScriptKind.JSX : ts.ScriptKind.TS
  const source = ts.createSourceFile(filePath, sourceText, ts.ScriptTarget.Latest, true, scriptKind)
  const roots: FrontendAstNode[] = []
  const visit = (node: ts.Node, insideJsx: boolean) => {
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      if (!insideJsx) roots.push(mapJsxNode(node, source, root))
      ts.forEachChild(node, (child) => visit(child, true))
      return
    }
    if (ts.isJsxFragment(node)) {
      if (!insideJsx) roots.push(mapJsxNode(node, source, root))
      ts.forEachChild(node, (child) => visit(child, true))
      return
    }
    ts.forEachChild(node, (child) => visit(child, insideJsx))
  }
  visit(source, false)
  return { file: relative(root, filePath) || filePath, language, roots }
}

export function diffFrontendMaps(before: FrontendMap, after: FrontendMap): AstDiff {
  const oldNodes = flattenMap(before)
  const newNodes = flattenMap(after)
  const added: FrontendAstNode[] = []
  const removed: FrontendAstNode[] = []
  const changed: AstDiff['changed'] = []
  for (const [id, node] of newNodes) {
    const old = oldNodes.get(id)
    if (!old) added.push(node)
    else {
      const changes = compareNodes(old, node)
      if (changes.length) changed.push({ before: old, after: node, changes })
    }
  }
  for (const [id, node] of oldNodes) if (!newNodes.has(id)) removed.push(node)
  return { added, removed, changed }
}

export type ComponentMeasurement = {
  nodeId: string
  viewport: { name: string; width: number; height: number }
  rect: { x: number; y: number; width: number; height: number }
  visible: boolean
  overflow?: { x: number; y: number }
  loadState?: 'initial' | 'loading' | 'ready' | 'empty' | 'error' | 'offline'
  performance?: { renderMs?: number; interactionMs?: number; longTasks?: number }
}

export type RuntimeEvidence = {
  commit: string
  route: string
  measurements: ComponentMeasurement[]
  cacheEvents: Array<{ key: string; operation: 'hit' | 'miss' | 'write' | 'invalidate'; at: number; source?: string }>
  networkEvents: Array<{ request: string; method: string; status: number; durationMs: number; cache: 'hit' | 'miss' | 'unknown' }>
}

export function diffRuntimeEvidence(before: RuntimeEvidence, after: RuntimeEvidence) {
  const beforeByKey = new Map(before.measurements.map((item) => [`${item.nodeId}:${item.viewport.name}`, item]))
  const afterByKey = new Map(after.measurements.map((item) => [`${item.nodeId}:${item.viewport.name}`, item]))
  const layoutChanges = [...afterByKey].flatMap(([key, current]) => {
    const previous = beforeByKey.get(key)
    if (!previous) return [{ key, type: 'added', current }]
    const changes: string[] = []
    if (previous.rect.width !== current.rect.width || previous.rect.height !== current.rect.height) changes.push('rect')
    if (previous.visible !== current.visible) changes.push('visibility')
    if (JSON.stringify(previous.overflow) !== JSON.stringify(current.overflow)) changes.push('overflow')
    if (changes.length === 0) return []
    return [{ key, type: 'changed', previous, current, changes }]
  })
  const cacheChanges = after.cacheEvents.filter((event) => !before.cacheEvents.some((old) => old.key === event.key && old.operation === event.operation && old.at === event.at))
  return { layoutChanges, cacheChanges, networkDelta: after.networkEvents.length - before.networkEvents.length }
}

function mapJsxNode(node: ts.JsxElement | ts.JsxSelfClosingElement | ts.JsxFragment, source: ts.SourceFile, root: string): FrontendAstNode {
  const start = node.getStart(source)
  const position = source.getLineAndCharacterOfPosition(start)
  const id = `${relative(root, source.fileName)}:${position.line + 1}:${position.character + 1}`
  if (ts.isJsxFragment(node)) return { id, kind: 'fragment', name: 'Fragment', props: {}, children: node.children.map((child) => mapChild(child, source, root)).filter(Boolean) as FrontendAstNode[], file: relative(root, source.fileName), line: position.line + 1, column: position.character + 1, sourceOffset: { start, end: node.end } }
  const tag = ts.isJsxElement(node) ? node.openingElement.tagName.getText(source) : node.tagName.getText(source)
  const attributes = ts.isJsxElement(node) ? node.openingElement.attributes : node.attributes
  const props: Record<string, string | true> = {}
  attributes.properties.forEach((attribute) => {
    if (ts.isJsxAttribute(attribute)) props[attribute.name.getText(source)] = attribute.initializer ? attribute.initializer.getText(source) : true
    else props[`...${attribute.expression.getText(source)}`] = true
  })
  const children = ts.isJsxElement(node) ? node.children.map((child) => mapChild(child, source, root)).filter(Boolean) as FrontendAstNode[] : []
  return { id, kind: 'element', name: tag, props, children, file: relative(root, source.fileName), line: position.line + 1, column: position.character + 1, sourceOffset: { start, end: node.end } }
}

function mapChild(node: ts.JsxChild, source: ts.SourceFile, root: string): FrontendAstNode | undefined {
  if (ts.isJsxText(node)) { const text = node.getText(source).replace(/\s+/g, ' ').trim(); if (!text) return undefined; const start = node.getStart(source); const position = source.getLineAndCharacterOfPosition(start); return { id: `${relative(root, source.fileName)}:${position.line + 1}:${position.character + 1}`, kind: 'text', name: 'text', props: {}, children: [], file: relative(root, source.fileName), line: position.line + 1, column: position.character + 1, sourceOffset: { start, end: node.end }, text } }
  if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node)) return mapJsxNode(node, source, root)
  return undefined
}

async function collectFiles(path: string): Promise<string[]> {
  const info = await stat(path)
  if (info.isFile()) return sourceExtensions.has(path.slice(path.lastIndexOf('.')).toLowerCase()) ? [path] : []
  const entries = await readdir(path, { withFileTypes: true })
  const nested = await Promise.all(entries.filter((entry) => !ignoredDirectories.has(entry.name)).map((entry) => collectFiles(resolve(path, entry.name))))
  return nested.flat().filter((file) => sourceExtensions.has(file.slice(file.lastIndexOf('.')).toLowerCase()))
}

function flattenMap(map: FrontendMap): Map<string, FrontendAstNode> { const result = new Map<string, FrontendAstNode>(); const visit = (node: FrontendAstNode) => { result.set(node.id, node); node.children.forEach(visit) }; map.files.forEach((file) => file.roots.forEach(visit)); return result }
function compareNodes(before: FrontendAstNode, after: FrontendAstNode): string[] { const changes: string[] = []; if (before.name !== after.name) changes.push('name'); if (JSON.stringify(before.props) !== JSON.stringify(after.props)) changes.push('props'); if (before.text !== after.text) changes.push('text'); if (before.children.length !== after.children.length) changes.push('children'); return changes }
