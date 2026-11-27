import { Article, Note, ScrapItem } from '../types';

export const DEFAULT_ARTICLE: Article = {
  id: 'Note-taking',
  title: 'Note-taking',
  source: 'wikipedia',
  lang: 'en',
  canonicalWikiTitle: 'Note-taking',
  canonicalWikiLang: 'en',
  url: 'https://en.wikipedia.org/wiki/Note-taking',
  thumbnail:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3f/A_student_taking_notes.jpg/640px-A_student_taking_notes.jpg',
  paras: [
    'Note-taking is the practice of recording information from different sources and platforms. By taking notes, the writer records the essence of the information, freeing their mind from having to recall everything.',
    'Notes are commonly drawn from a transient source, such as discussions, lectures, or online articles. People take notes to organize, synthesize, and structure their thoughts for writing, studying, and project planning.',
    'Modern digital note-taking allows writers to connect disparate ideas, organize thoughts into clear headings and tables, and build a lasting personal knowledge base with citations and visual sketches.'
  ]
};

export const ARTICLES: Article[] = [DEFAULT_ARTICLE];

export const NOTES0: Note[] = [
  {
    id: 1,
    title: 'What is Knowledger? (Getting Started)',
    type: 'Idea',
    tags: ['welcome', 'guide', 'features'],
    body: `<p><strong>What is Knowledger?</strong> Knowledger is a quiet workspace where you can research and write side by side—everything saved privately on your device.</p><p>Try out these interactive steps to explore your workspace:</p><div class="todo-item"><input type="checkbox" /><span><strong>Click to type:</strong> Tap or click anywhere in a note to write freely, or highlight text to reveal the icon toolbar for formatting, colors, and instant translation.</span></div><div class="todo-item"><input type="checkbox" /><span><strong>Rich formatting:</strong> Use headings, bold, italics, blockquotes, links, and highlights from the toolbar.</span></div><div class="todo-item"><input type="checkbox" /><span><strong>Insert tables &amp; tasks:</strong> Add tables with one-click row and column controls, plus interactive checkboxes.</span></div><div class="todo-item"><input type="checkbox" /><span><strong>Upload photos &amp; scribbles:</strong> Upload real images from your device or draw sketches on the ink canvas.</span></div><div class="todo-item"><input type="checkbox" /><span><strong>Unified Research Pane:</strong> Search Wikipedia, OpenAlex academic papers, and the Internet Archive beside your notes, and clip quotes straight into your writing.</span></div><div class="todo-item"><input type="checkbox" /><span><strong>Export anytime:</strong> Use the menu (⋮) to save as DOCX, DOC, PDF, Markdown, or HTML—or back up your entire library as a ZIP (TXT + DOCX) in Account.</span></div>`,
    q: [],
    ev: [
      {
        id: 101,
        type: 'evidence',
        text: 'Note-taking is the practice of recording information from different sources to help organize and synthesize thoughts for writing, learning, and projects.',
        at: Date.now() - 36e5,
        rev: false,
        sourceTitle: 'Note-taking',
        sourceUrl: 'https://en.wikipedia.org/wiki/Note-taking'
      }
    ],
    archived: false,
    createdAt: Date.now() - 36e5,
    updatedAt: Date.now()
  }
];

export const SCRAP0: ScrapItem[] = [];

export const NOTE_TYPES: Note['type'][] = [
  'Claim',
  'Summary',
  'Question',
  'Interpretation',
  'Idea',
  'Reference'
];
