import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import './styles.css'

type VariantId = 'quiet-canvas' | 'command-room' | 'field-notes'
type BlockType = 'paragraph' | 'heading' | 'check' | 'quote' | 'code'
type Block = { id: number; type: BlockType; text: string; checked?: boolean }

const variantData: Record<VariantId, { name: string; note: string; accent: string; density: string }> = {
  'quiet-canvas': {
    name: 'Quiet canvas',
    note: 'Document first, inspector at the edge',
    accent: 'Indigo anchor',
    density: 'Low chrome',
  },
  'command-room': {
    name: 'Command room',
    note: 'Sharper controls for a power-user team',
    accent: 'Signal orange',
    density: 'High signal',
  },
  'field-notes': {
    name: 'Field notes',
    note: 'A softer surface for exploratory planning',
    accent: 'Olive marker',
    density: 'Open canvas',
  },
}

const intentQuestions = [
  { id: 'entry', question: 'When the workspace is empty, what should feel ready first?', options: ['A blank document, cursor ready', 'A Create page action', 'A template chooser'] },
  { id: 'sharing', question: 'When should collaboration become visible?', options: ['In the page header immediately', 'After the first paragraph', 'Inside a share command'] },
  { id: 'mobile', question: 'What happens to secondary actions on mobile?', options: ['Move them into an overflow menu', 'Keep them horizontally scrollable', 'Stack them below the title'] },
]

const initialBlocks: Block[] = [
  { id: 1, type: 'paragraph', text: 'A shared product brief that stays close to the work.' },
  { id: 2, type: 'heading', text: 'What we are solving' },
  { id: 3, type: 'paragraph', text: 'Teams lose the shape of an idea between a short brief and a large implementation. This workspace keeps intent, decisions, and the document in one loop.' },
  { id: 4, type: 'check', text: 'Keep the document in the visual foreground', checked: true },
  { id: 5, type: 'check', text: 'Make every interpretation easy to compare', checked: true },
  { id: 6, type: 'check', text: 'Promote only after an explicit approval', checked: false },
  { id: 7, type: 'quote', text: 'The smallest useful spec is a runnable decision.' },
  { id: 8, type: 'code', text: 'intent.promote(approvedVariant).verify()' },
]

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></>,
    command: <><path d="M8 4 4 8l4 4" /><path d="m16 4 4 4-4 4" /><path d="M14 20 10 4" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    chevron: <path d="m8 10 4 4 4-4" />,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    sliders: <><path d="M4 6h8M16 6h4M4 12h3M11 12h9M4 18h8M16 18h4" /><circle cx="14" cy="6" r="2" /><circle cx="9" cy="12" r="2" /><circle cx="14" cy="18" r="2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    eye: <><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.5" /></>,
    bolt: <path d="m13 2-9 12h7l-1 8 9-12h-7l1-8Z" />,
    more: <><circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none" /></>,
    file: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v5h5M9 12h6M9 16h6" /></>,
    user: <><circle cx="12" cy="8" r="3" /><path d="M5 21c.6-3.6 3-5 7-5s6.4 1.4 7 5" /></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
  }
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

function App() {
  const [variant, setVariant] = useState<VariantId>('quiet-canvas')
  const [page, setPage] = useState('Northstar brief')
  const [title, setTitle] = useState('Northstar workspace')
  const [blocks, setBlocks] = useState(initialBlocks)
  const [showSlash, setShowSlash] = useState(false)
  const [decision, setDecision] = useState<string | null>(null)
  const [promoted, setPromoted] = useState(false)
  const [mobilePanel, setMobilePanel] = useState<'rail' | 'inspector' | null>(null)
  const [intentAnswers, setIntentAnswers] = useState<Record<string, string>>({})

  const activeVariant = variantData[variant]
  const completed = useMemo(() => blocks.filter((block) => block.type === 'check' && block.checked).length, [blocks])

  function updateBlock(id: number, text: string) {
    setBlocks((current) => current.map((block) => block.id === id ? { ...block, text } : block))
  }

  function toggleBlock(id: number) {
    setBlocks((current) => current.map((block) => block.id === id ? { ...block, checked: !block.checked } : block))
  }

  function insertBlock(type: BlockType) {
    setBlocks((current) => [...current, { id: Date.now(), type, text: type === 'heading' ? 'New section' : type === 'check' ? 'New decision' : 'Start writing…', checked: type === 'check' ? false : undefined }])
    setShowSlash(false)
  }

  function chooseVariant(id: VariantId) {
    setVariant(id)
    setDecision(null)
    setPromoted(false)
  }

  return (
    <div className={`app-shell theme-${variant}`}>
      <header className="topbar">
        <button className="brand" aria-label="Intent Compiler home"><span className="brand-mark"><Icon name="command" size={16} /></span><span>intent compiler</span></button>
        <div className="breadcrumb"><span className="crumb-muted">projects</span><span>/</span><strong>northstar</strong><span className="live-dot" /> <span className="sync-text">synced</span></div>
        <div className="top-actions">
          <button className="top-icon" aria-label="Search"><Icon name="search" /></button>
          <button className="top-icon" aria-label="Keyboard shortcuts"><Icon name="command" /></button>
          <div className="avatar avatar-you">IS</div>
        </div>
      </header>

      <div className="mobile-toolbar">
        <button onClick={() => setMobilePanel(mobilePanel === 'rail' ? null : 'rail')}><Icon name="menu" size={17} /> Pages</button>
        <span>{page}</span>
        <button onClick={() => setMobilePanel(mobilePanel === 'inspector' ? null : 'inspector')}><Icon name="sliders" size={17} /> Intent</button>
      </div>

      <main className="workspace">
        <aside className={`project-rail ${mobilePanel === 'rail' ? 'mobile-open' : ''}`}>
          <div className="rail-header"><span className="workspace-glyph">N</span><div><strong>Northstar</strong><small>Product workspace</small></div><button className="rail-more" aria-label="Workspace menu"><Icon name="more" size={16} /></button></div>
          <div className="rail-search"><Icon name="search" size={15} /><span>Find anything</span><kbd>⌘ K</kbd></div>
          <nav className="rail-nav" aria-label="Workspace navigation">
            <button><Icon name="grid" size={16} /> Overview</button>
            <button className="active"><Icon name="bolt" size={16} /> Intent lab <span className="nav-count">3</span></button>
            <button><Icon name="check" size={16} /> Decisions <span className="nav-count quiet">8</span></button>
          </nav>
          <div className="pages-heading"><span>Pages</span><button onClick={() => setPage('Untitled page')} aria-label="Add page"><Icon name="plus" size={15} /></button></div>
          <div className="page-tree">
            <button className={page === 'Northstar brief' ? 'page-active' : ''} onClick={() => setPage('Northstar brief')}><span className="page-emoji">✦</span> Northstar brief</button>
            <button className={page === 'Launch checklist' ? 'page-active' : ''} onClick={() => setPage('Launch checklist')}><span className="page-emoji">☑</span> Launch checklist</button>
            <button className={page === 'Research notes' ? 'page-active' : ''} onClick={() => setPage('Research notes')}><span className="page-emoji">⌁</span> Research notes</button>
            <button className={page === 'Untitled page' ? 'page-active' : ''} onClick={() => setPage('Untitled page')}><span className="page-emoji dim">＋</span> Untitled page</button>
          </div>
          <div className="rail-bottom"><div className="usage-label"><span>Compiler context</span><strong>68%</strong></div><div className="usage-bar"><span /></div><small>Capsule + 4 decisions loaded</small></div>
        </aside>

        <section className="document-zone">
          <div className="document-toolbar"><div className="doc-location"><span className="doc-icon">✦</span><span>{page}</span><Icon name="chevron" size={14} /></div><div className="doc-actions"><span className="saved-label"><span className="saved-check">✓</span> Saved just now</span><button className="doc-action"><Icon name="eye" size={16} /> Preview</button><button className="doc-action"><Icon name="more" size={16} /></button></div></div>
          <article className="document">
            <div className="document-heading"><div className="title-icon">✦</div><input value={title} onChange={(event) => setTitle(event.target.value)} aria-label="Page title" /><button className="share-button"><span className="avatar avatar-small">IS</span><span className="avatar avatar-small avatar-iris">MK</span><span>Share</span></button></div>
            <div className="document-meta"><span>Last edited by <strong>Ishan</strong></span><span>•</span><span>Product brief</span><span>•</span><span>{completed}/3 decisions complete</span></div>
            <div className="block-list">
              {blocks.map((block) => <BlockRow key={block.id} block={block} onChange={updateBlock} onToggle={toggleBlock} />)}
            </div>
            <div className="insert-area">
              <button className="add-block" onClick={() => setShowSlash(!showSlash)}><Icon name="plus" size={16} /> Add a block <kbd>/</kbd></button>
              {showSlash && <div className="slash-menu"><div className="slash-title">Insert block</div><button onClick={() => insertBlock('paragraph')}><span className="slash-symbol">T</span><span><strong>Text</strong><small>Start with a blank line</small></span></button><button onClick={() => insertBlock('heading')}><span className="slash-symbol">H</span><span><strong>Heading</strong><small>Give a section a clear shape</small></span></button><button onClick={() => insertBlock('check')}><span className="slash-symbol">✓</span><span><strong>Checklist</strong><small>Track a decision or task</small></span></button><button onClick={() => insertBlock('quote')}><span className="slash-symbol">“</span><span><strong>Quote</strong><small>Pull an idea into focus</small></span></button></div>}
            </div>
            <div className="document-footer"><span><Icon name="command" size={14} /> Press <kbd>⌘ /</kbd> for shortcuts</span><span>Private to Northstar</span></div>
          </article>
        </section>

        <aside className={`inspector ${mobilePanel === 'inspector' ? 'mobile-open' : ''}`}>
          <div className="inspector-head"><div><div className="inspector-title"><span className="compiler-spark">✳</span> Intent lab</div><p>Make the fuzzy part runnable.</p></div><button className="close-mobile" onClick={() => setMobilePanel(null)}>×</button><span className="inspector-status"><span /> live</span></div>
          <div className="inspector-scroll">
            <section className="intent-section capsule-section"><div className="section-label"><span>Intent capsule</span><button>edit</button></div><p className="capsule-quote">“A quiet, fast workspace where a team can shape a living product brief together.”</p><div className="constraint-list"><span><i className="constraint-dot must" /> document in foreground</span><span><i className="constraint-dot must" /> obvious hierarchy</span><span><i className="constraint-dot avoid" /> no generic AI chat</span></div><div className="token-meter"><div><span>Context budget</span><strong>412 / 600 tokens</strong></div><div className="meter"><span /></div></div></section>
            <section className="intent-section question-section"><div className="section-label"><span>Intent questions</span><span className="step-count">{Object.keys(intentAnswers).length} / {intentQuestions.length} answered</span></div><p className="section-helper">Resolve the choices most likely to change the build. The answers become proof predicates.</p>{intentQuestions.map((question, index) => <div className={`intent-question ${intentAnswers[question.id] ? 'answered' : ''}`} key={question.id}><div className="question-number">{index + 1}</div><div className="question-body"><strong>{question.question}</strong><div className="question-options">{question.options.map((option) => <button key={option} className={intentAnswers[question.id] === option ? 'picked' : ''} onClick={() => setIntentAnswers((current) => ({ ...current, [question.id]: option }))}><span>{String.fromCharCode(65 + question.options.indexOf(option))}</span>{option}</button>)}</div></div></div>)}</section>
            <section className="intent-section variant-section"><div className="section-label"><span>Runnable directions <em>3</em></span><button><Icon name="sliders" size={14} /> tune</button></div><p className="section-helper">Switch the whole surface. Your choice becomes memory.</p><div className="variant-list">{(Object.keys(variantData) as VariantId[]).map((id, index) => <button key={id} className={`variant-row ${variant === id ? 'selected' : ''}`} onClick={() => chooseVariant(id)}><span className={`variant-letter variant-${index}`}>{String.fromCharCode(65 + index)}</span><span className="variant-copy"><strong>{variantData[id].name}</strong><small>{variantData[id].note}</small></span>{variant === id && <span className="selected-mark">✓</span>}</button>)}</div></section>
            <section className="intent-section compare-section"><div className="section-label"><span>Pairwise approval</span><span className="step-count">step 2 of 3</span></div><div className="compare-prompt"><span className="compare-glyph">↔</span><div><strong>Which direction feels more like the brief?</strong><small>Pick once. Keep moving.</small></div></div><div className="compare-actions"><button className={decision === 'quiet' ? 'choice chosen' : 'choice'} onClick={() => setDecision('quiet')}><span className="choice-key">A</span><span><strong>Quiet canvas</strong><small>Less chrome</small></span></button><button className={decision === 'command' ? 'choice chosen' : 'choice'} onClick={() => setDecision('command')}><span className="choice-key key-b">B</span><span><strong>Command room</strong><small>More controls</small></span></button></div>{decision && <div className="preference-saved"><span>✓</span> Preference recorded <button onClick={() => setDecision(null)}>undo</button></div>}</section>
            <section className="intent-section promote-section"><div className="section-label"><span>Safe promotion</span><span className="promote-state">{promoted ? 'promoted' : 'draft'}</span></div><div className="promotion-copy"><div className="promotion-icon"><Icon name={promoted ? 'check' : 'arrow'} size={16} /></div><div><strong>{promoted ? `${activeVariant.name} is the source of truth` : `Promote ${activeVariant.name}`}</strong><p>{promoted ? 'Implementation boundary and verification plan are ready.' : 'Turn this direction into a bounded implementation decision.'}</p></div></div><button className={`promote-button ${promoted ? 'done' : ''}`} onClick={() => setPromoted(true)} disabled={promoted}><span>{promoted ? 'Promoted to implementation' : 'Promote selected direction'}</span><Icon name={promoted ? 'check' : 'arrow'} size={15} /></button></section>
            <section className="verify-section"><div className="verify-head"><span><Icon name="check" size={15} /> Verification</span><span className="verify-score">4 / 5 ready</span></div><div className="verify-list"><VerifyRow label="Visual states" done /><VerifyRow label="Block interactions" done /><VerifyRow label="Responsive behavior" done /><VerifyRow label="Intent drift guard" done={promoted} /><VerifyRow label="Two-user convergence" done={false} /></div><button className="verify-button">Open verification plan <Icon name="arrow" size={14} /></button></section>
          </div>
        </aside>
      </main>
    </div>
  )
}

function BlockRow({ block, onChange, onToggle }: { block: Block; onChange: (id: number, text: string) => void; onToggle: (id: number) => void }) {
  if (block.type === 'heading') return <div className="block-row heading-row"><div className="block-handle">⋮⋮</div><h2 contentEditable suppressContentEditableWarning onBlur={(event) => onChange(block.id, event.currentTarget.textContent || '')}>{block.text}</h2></div>
  if (block.type === 'quote') return <div className="block-row quote-row"><div className="block-handle">⋮⋮</div><blockquote contentEditable suppressContentEditableWarning onBlur={(event) => onChange(block.id, event.currentTarget.textContent || '')}>{block.text}</blockquote></div>
  if (block.type === 'code') return <div className="block-row code-row"><div className="block-handle">⋮⋮</div><code contentEditable suppressContentEditableWarning onBlur={(event) => onChange(block.id, event.currentTarget.textContent || '')}>{block.text}</code></div>
  if (block.type === 'check') return <div className={`block-row check-row ${block.checked ? 'is-checked' : ''}`}><div className="block-handle">⋮⋮</div><button className="check-box" onClick={() => onToggle(block.id)} aria-label={block.checked ? 'Mark incomplete' : 'Mark complete'}>{block.checked && <Icon name="check" size={12} />}</button><p contentEditable suppressContentEditableWarning onBlur={(event) => onChange(block.id, event.currentTarget.textContent || '')}>{block.text}</p></div>
  return <div className="block-row paragraph-row"><div className="block-handle">⋮⋮</div><p contentEditable suppressContentEditableWarning onBlur={(event) => onChange(block.id, event.currentTarget.textContent || '')}>{block.text}</p></div>
}

function VerifyRow({ label, done }: { label: string; done: boolean }) {
  return <div className={`verify-row ${done ? 'done' : ''}`}><span className="verify-icon">{done ? '✓' : '○'}</span><span>{label}</span><span className="verify-kind">{done ? 'covered' : 'next'}</span></div>
}

export default App
