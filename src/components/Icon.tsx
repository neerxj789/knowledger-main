import React from 'react';
import {
  Home,
  Folder,
  Library,
  FileText,
  Tag,
  Bookmark,
  Share,
  Search,
  Settings,
  Moon,
  Sun,
  BookOpen,
  Copy,
  Translate,
  MoreHorizontal,
  ChevronRight,
  ChevronLeft,
  ChevronUp,
  ChevronDown,
  ArrowLeft,
  AppsGrid,
  Close,
  Scan,
  Plus,
  Trash,
  Check,
  Edit,
  Menu,
  Archive,
  User,
  Globe,
  Download,
  Upload,
  Undo,
  Redo,
  Camera,
  Image,
  Table,
  MoreVertical,
  Link,
  Palette,
  HelpCircle,
  Database,
  LogOut,
  ExternalLink,
  Compose,
  Scissors,
  Highlighter,
  ListBullet,
  ListOrdered,
  ListChecks,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Quote,
  Eraser,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Typography,
  SelectAll,
  Writing,
  CheckCircle,
  BrowserSearch,
  SidebarLeft,
  SidebarRight,
  Exchange,
  Scribble,
  Heading,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Paragraph,
  Indent,
  Outdent,
  Unlink,
  type KineticIconProps
} from 'kinetic-ui-icons/react';

interface IconProps {
  name: string;
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}

type KineticComp = React.ComponentType<KineticIconProps>;

const KINETIC_MAP: Record<string, KineticComp> = {
  home: Home,
  folder: Folder,
  library: Library,
  'file-text': FileText,
  tags: Tag,
  bookmark: Bookmark,
  network: Share,
  search: Search,
  settings: Settings,
  moon: Moon,
  sun: Sun,
  'book-open': BookOpen,
  copy: Copy,
  languages: Translate,
  'more-horizontal': MoreHorizontal,
  'chevron-right': ChevronRight,
  'chevron-left': ChevronLeft,
  'chevron-up': ChevronUp,
  'chevron-down': ChevronDown,
  'arrow-left': ArrowLeft,
  'layout-grid': AppsGrid,
  x: Close,
  'maximize-2': Scan,
  plus: Plus,
  trash: Trash,
  check: Check,
  edit: Edit,
  menu: Menu,
  archive: Archive,
  user: User,
  globe: Globe,
  download: Download,
  upload: Upload,
  undo: Undo,
  redo: Redo,
  camera: Camera,
  image: Image,
  table: Table,
  'more-vertical': MoreVertical,
  link: Link,
  unlink: Unlink,
  palette: Palette,
  'help-circle': HelpCircle,
  database: Database,
  'log-out': LogOut,
  'external-link': ExternalLink,
  pencil: Compose,
  scissors: Scissors,
  highlighter: Highlighter,
  list: ListBullet,
  'list-ordered': ListOrdered,
  bold: Bold,
  italic: Italic,
  underline: Underline,
  strikethrough: Strikethrough,
  quote: Quote,
  eraser: Eraser,
  'align-left': AlignLeft,
  'align-center': AlignCenter,
  'align-right': AlignRight,
  indent: Indent,
  outdent: Outdent,
  heading: Heading,
  h1: Heading1,
  h2: Heading2,
  h3: Heading3,
  h4: Heading4,
  paragraph: Paragraph,
  scribble: Scribble,
  type: Typography,
  'select-all': SelectAll,
  pen: Writing,
  'check-square': ListChecks,
  'check-circle': CheckCircle,
  'browser-search': BrowserSearch,
  compass: BrowserSearch,
  'panel-left': SidebarLeft,
  'panel-right': SidebarRight,
  'panel-right-close': SidebarRight,
  'rotate-ccw': Undo,
  'rotate-cw': Redo,
  crop: Scan,
  'flip-horizontal': Exchange
};

export function Icon({ name, size = 18, className = '', style }: IconProps) {
  if (name === 'square') {
    return (
      <span
        className={`icon ${className}`.trim()}
        style={{ width: size, height: size, ...style }}
      >
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="4" y="4" width="16" height="16" rx="3.5" />
        </svg>
      </span>
    );
  }

  if (name === 'check-square') {
    return (
      <span
        className={`icon ${className}`.trim()}
        style={{ width: size, height: size, ...style }}
      >
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.85}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
          <polyline points="8 12.2 10.8 15 16 9.5" />
        </svg>
      </span>
    );
  }

  const KineticIcon = KINETIC_MAP[name];
  if (KineticIcon) {
    return (
      <span
        className={`icon ${className}`.trim()}
        style={{ width: size, height: size, ...style }}
      >
        <KineticIcon size={size} strokeWidth={1.75} radius={2.5} />
      </span>
    );
  }

  return null;
}
