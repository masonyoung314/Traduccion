# System Design Document: Traduccion
**Next-Generation AI-Assisted Translation Workbench with Segment-Level Confidence Scoring & Workspace Management**

---

## Goal Description

The objective of **Traduccion** is to create a modern, sleek, and intelligent Computer-Assisted Translation (CAT) web application designed specifically for professional and freelance translators. 

Unlike traditional black-box translation tools (e.g., Google Translate, DeepL) that output raw target text with no indication of nuance or reliability, and unlike legacy desktop CAT tools (e.g., SDL Trados, memoQ) that suffer from dated, clunky interfaces and steep learning curves, **Traduccion** is designed around a **Human-in-the-Loop (HITL) AI paradigm**:
1. **AI Proposes, Human Disposes**: The AI translates text or uploaded documents segment-by-segment (sentence or clause level).
2. **Confidence-Scored Translation ("The Cool Part")**: The AI engine computes a granular confidence rating ($0\% - 100\%$) for every translated segment, factoring in semantic ambiguity, idiomatic complexity, terminology consistency, and cultural context.
3. **Smart Flagging & Inspector**: Low-confidence and ambiguous segments are automatically flagged with visual cues. The translator can inspect why the AI struggled, view alternative translations, and edit segments directly.
4. **Google Drive-Style Workspace**: Translators have user accounts with a full folder hierarchy, tags, search, document status tracking (Draft, Needs Review, Completed), and version history to revisit and update past work at any time.
5. **Modern, Aesthetic Dual-Pane Studio**: A minimalist, clean split-pane interface (source on left, editable target on right) with synchronized scrolling, keyboard shortcuts, and dark/light modes.

```mermaid
graph TD
    User([Translator / User]) -->|Uploads / Pastes Document| Client[Traduccion Modern Web App]
    Client -->|Auth / Session| AuthSvc[Supabase / NextAuth Service]
    Client -->|Folder & File Hierarchy| DocMgmt[Document & Workspace Manager]
    Client -->|Trigger Translation| TransEngine[AI Translation & Confidence Engine]
    
    subgraph "AI Confidence Engine"
        TransEngine -->|1. Segment Text| Segmenter[Sentence / Clause Segmenter]
        Segmenter -->|2. Parallel Batching| LLM[Gemini 2.5 Flash / Pro API]
        LLM -->|3. Structured JSON + Metrics| EvalModule[Confidence & Nuance Evaluator]
        EvalModule -->|4. High / Med / Low Flags| Streamer[SSE Stream to Client]
    end

    subgraph "Persistence Layer"
        DocMgmt -->|PostgreSQL Schema| DB[(Relational DB + RLS)]
        DocMgmt -->|Raw / Export Files| ObjectStore[(Encrypted Cloud Storage)]
    end

    Streamer -->|Real-Time Segment Output| DualPane[Interactive Dual-Pane Editor]
    DualPane -->|Human Edits & Overrides| DB
```

---

## User Review Required

> [!IMPORTANT]
> **Key Architecture Decisions for Approval:**
> 1. **Primary Tech Stack**: 
>    - **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui + Radix UI, Framer Motion, and `@tanstack/react-virtual` (for high-performance scrolling of large 5,000+ segment documents).
>    - **Backend & Database**: Next.js Server Actions & Route Handlers with **Supabase (PostgreSQL with Row Level Security, Auth, and Storage)** for tenant isolation, file uploads, and session management.
>    - **AI Engine**: Google Gemini API via official SDK (`@google/genai`) using `gemini-2.5-flash` for high-speed, cost-effective translation with structured JSON output and reasoning.
> 2. **Confidence Metric Model**:
>    - We use structured JSON prompting where the LLM evaluates its own translation against a formal 4-part rubric: lexical certainty, idiomatic transfer, syntax preservation, and register consistency. Segments with composite score $< 65\%$ are automatically flagged for review.
> 3. **File Support Strategy**:
>    - Initial support: `.txt`, `.md`, `.docx` (via `mammoth`), `.pdf` (text extraction via `unpdf`), and `.srt` (subtitle timestamps preserved).
>    - Export support: `.docx`, `.txt`, `.pdf`, `.json` bilingual interchange format.

---

## Open Questions

> [!NOTE]
> Please review these optional enhancements during planning:
> 1. **Translation Memory (TM) & Glossary Support**: Should we include custom user glossaries (e.g., legal, medical, tech terminology dictionaries) where translators can define specific term translations that the AI is strictly forced to follow? *(Recommended for Phase 2)*
> 2. **AI Provider Flexibility**: While the default provider is Gemini 2.5 Flash for performance and cost, should the backend architecture support BYOK (Bring Your Own Key) for OpenAI / Anthropic models?
> 3. **Collaborative Sharing**: Should files in the Google Drive system support sharing with other translators (read/edit permissions), or strictly single-user workspaces initially?

---

## Proposed Changes & Specifications

Grouped by system components in order of dependency.

---

### Component 1: Database Architecture & Domain Models

The storage layer enforces strict multi-tenant isolation via PostgreSQL Row-Level Security (RLS). Every document, folder, and segment belongs to an authenticated user (`user_id`).

#### Database Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ FOLDERS : owns
    USERS ||--o{ DOCUMENTS : owns
    FOLDERS ||--o{ DOCUMENTS : contains
    FOLDERS ||--o{ FOLDERS : "parent of (nested)"
    DOCUMENTS ||--o{ SEGMENTS : contains
    DOCUMENTS ||--o{ DOCUMENT_VERSIONS : tracks
    SEGMENTS ||--o{ SEGMENT_ALTERNATIVES : provides

    USERS {
        uuid id PK
        string email
        string full_name
        string avatar_url
        timestamp created_at
    }

    FOLDERS {
        uuid id PK
        uuid user_id FK
        uuid parent_id FK "nullable for root"
        string name
        string color
        timestamp created_at
        timestamp updated_at
    }

    DOCUMENTS {
        uuid id PK
        uuid user_id FK
        uuid folder_id FK "nullable (root)"
        string title
        string source_lang
        string target_lang
        string status "DRAFT | TRANSLATING | NEEDS_REVIEW | COMPLETED"
        int total_segments
        int flagged_segments
        int verified_segments
        float average_confidence
        string original_file_url
        string file_type "txt | docx | pdf | srt | manual"
        timestamp created_at
        timestamp updated_at
    }

    SEGMENTS {
        uuid id PK
        uuid document_id FK
        int segment_order
        text source_text
        text target_text
        text original_ai_text
        float confidence_score "0.00 to 1.00"
        boolean is_flagged
        string flag_reason
        boolean is_human_verified
        timestamp updated_at
    }

    SEGMENT_ALTERNATIVES {
        uuid id PK
        uuid segment_id FK
        text alternative_text
        string tone_label "literal | formal | colloquial | creative"
        string explanation
    }

    DOCUMENT_VERSIONS {
        uuid id PK
        uuid document_id FK
        int version_number
        jsonb snapshot_data
        string commit_note
        timestamp created_at
    }
```

#### Complete Prisma Schema (`prisma/schema.prisma`)

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum DocumentStatus {
  DRAFT
  TRANSLATING
  NEEDS_REVIEW
  COMPLETED
}

enum FileType {
  MANUAL
  TXT
  MARKDOWN
  DOCX
  PDF
  SRT
}

model User {
  id            String     @id @default(uuid())
  email         String     @unique
  fullName      String?
  avatarUrl     String?
  folders       Folder[]
  documents     Document[]
  glossaries    Glossary[]
  createdAt     DateTime   @default(now())
  updatedAt     DateTime   @updatedAt
}

model Folder {
  id          String     @id @default(uuid())
  userId      String
  user        User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  parentId    String?
  parent      Folder?    @relation("FolderHierarchy", fields: [parentId], references: [id], onDelete: Cascade)
  children    Folder[]   @relation("FolderHierarchy")
  name        String
  color       String?    @default("#64748b")
  documents   Document[]
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt

  @@index([userId, parentId])
}

model Document {
  id                 String           @id @default(uuid())
  userId             String
  user               User             @relation(fields: [userId], references: [id], onDelete: Cascade)
  folderId           String?
  folder             Folder?          @relation(fields: [folderId], references: [id], onDelete: SetNull)
  title              String
  sourceLang         String           @default("auto")
  targetLang         String
  status             DocumentStatus   @default(DRAFT)
  fileType           FileType         @default(MANUAL)
  originalFileUrl    String?
  totalSegments      Int              @default(0)
  flaggedSegments    Int              @default(0)
  verifiedSegments   Int              @default(0)
  averageConfidence  Float            @default(0.0)
  segments           Segment[]
  versions           DocumentVersion[]
  isFavorite         Boolean          @default(false)
  isArchived         Boolean          @default(false)
  createdAt          DateTime         @default(now())
  updatedAt          DateTime         @updatedAt

  @@index([userId, folderId])
  @@index([status])
}

model Segment {
  id               String               @id @default(uuid())
  documentId       String
  document         Document             @relation(fields: [documentId], references: [id], onDelete: Cascade)
  segmentOrder     Int
  sourceText       String               @db.Text
  targetText       String               @db.Text
  originalAiText   String               @db.Text
  confidenceScore  Float                @default(1.0)
  isFlagged        Boolean              @default(false)
  flagReason       String?
  isHumanVerified  Boolean              @default(false)
  alternatives     SegmentAlternative[]
  createdAt        DateTime             @default(now())
  updatedAt        DateTime             @updatedAt

  @@index([documentId, segmentOrder])
}

model SegmentAlternative {
  id              String   @id @default(uuid())
  segmentId       String
  segment         Segment  @relation(fields: [segmentId], references: [id], onDelete: Cascade)
  alternativeText String   @db.Text
  toneLabel       String?  // "formal", "idiomatic", "literal", "concise"
  explanation     String?
}

model DocumentVersion {
  id            String   @id @default(uuid())
  documentId    String
  document      Document @relation(fields: [documentId], references: [id], onDelete: Cascade)
  versionNumber Int
  snapshotData  Json
  commitNote    String?
  createdAt     DateTime @default(now())

  @@index([documentId, versionNumber])
}

model Glossary {
  id          String         @id @default(uuid())
  userId      String
  user        User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  name        String
  sourceLang  String
  targetLang  String
  entries     GlossaryTerm[]
  createdAt   DateTime       @default(now())
}

model GlossaryTerm {
  id          String   @id @default(uuid())
  glossaryId  String
  glossary    Glossary @relation(fields: [glossaryId], references: [id], onDelete: Cascade)
  sourceTerm  String
  targetTerm  String
  notes       String?
}
```

---

### Component 2: The AI Confidence Rating & Flagging Engine ("The Cool Part")

#### Prompt Architecture & Rubric Calibration
The primary challenge in automated translation quality assessment is that standard token log-probabilities do not reliably identify translation blunders, false cognates, cultural idioms, or tone mismatches. 

To achieve human-grade confidence analysis, **Traduccion** utilizes a calibrated **Multi-Factor Evaluative Translation System**:

```
Input Segment (Source)
      │
      ▼
┌────────────────────────────────────────────────────────┐
│ Gemini 2.5 Structured Reasoning Prompt                 │
│                                                        │
│ Evaluates:                                             │
│ 1. Lexical & Terminology Ambiguity (Weight: 30%)       │
│ 2. Idiomatic & Cultural Transfer (Weight: 30%)        │
│ 3. Register & Tone Mismatch (Weight: 20%)              │
│ 4. Structural & Syntactic Divergence (Weight: 20%)     │
└────────────────────────────────────────────────────────┘
      │
      ▼
Output: Segment JSON Schema (Draft Translation + Confidence + Flags + Alternatives)
```

#### JSON Output Schema (Defined with Zod / Gemini Schema)
```typescript
import { z } from "zod";

export const SegmentTranslationSchema = z.object({
  segmentOrder: z.number(),
  sourceText: z.string(),
  targetText: z.string(),
  confidenceScore: z.number().min(0).max(1),
  isFlagged: z.boolean(),
  flagReason: z.string().nullable().describe("Clear, concise explanation if confidence < 0.65 or potential ambiguity detected"),
  rubricScores: z.object({
    lexicalCertainty: z.number().min(0).max(1),
    idiomaticTransfer: z.number().min(0).max(1),
    registerMatch: z.number().min(0).max(1),
    syntacticClarity: z.number().min(0).max(1),
  }),
  alternatives: z.array(
    z.object({
      alternativeText: z.string(),
      toneLabel: z.enum(["formal", "colloquial", "literal", "concise"]),
      explanation: z.string(),
    })
  ).default([]),
});

export const TranslationBatchResponseSchema = z.object({
  detectedSourceLang: z.string().optional(),
  segments: z.array(SegmentTranslationSchema),
});
```

#### Segmentation & Streaming Implementation (`src/lib/ai/translator.ts`)

```typescript
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI();

export function segmentSourceText(text: string, locale: string = "en"): string[] {
  // Use Intl.Segmenter for language-aware sentence boundary detection
  // with fallback for line breaks / paragraph splits
  const segmenter = new Intl.Segmenter(locale, { granularity: "sentence" });
  const segments: string[] = [];
  
  for (const { segment } of segmenter.segment(text)) {
    const trimmed = segment.trim();
    if (trimmed.length > 0) {
      segments.push(trimmed);
    }
  }
  return segments;
}

export async function translateSegmentBatch(params: {
  segments: { id: number; text: string }[];
  sourceLang: string;
  targetLang: string;
  contextHint?: string;
}) {
  const prompt = `
You are Traduccion AI, an elite professional translation engine and translation quality critic.
Your role is to translate each source segment from ${params.sourceLang} into ${params.targetLang}, evaluate translation confidence strictly, and flag difficult or ambiguous segments.

Rubric for confidenceScore (0.0 to 1.0):
- 0.90 - 1.00: High confidence. Straightforward, unambiguous, standard vocabulary and syntax.
- 0.65 - 0.89: Moderate confidence. Valid translation, but minor stylistic choices or mild ambiguity exist.
- 0.00 - 0.64: LOW CONFIDENCE (FLAGGED). Idioms, culture-specific references, slang, legal/technical terms with multiple valid meanings, or sentence fragments. Must include flagReason and 2-3 alternatives with tone labels.

Source Segments:
${JSON.stringify(params.segments, null, 2)}
`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      // Enforce structured schema
      systemInstruction: "Always produce faithful, nuanced translations with realistic quality self-assessment.",
      temperature: 0.2, // Low temperature for deterministic, high-fidelity translation
    },
  });

  return JSON.parse(response.text);
}
```

---

### Component 3: The Dual-Pane Modern Translation Studio UI

The Translation Studio is the core editing workspace. It must feel fluid, responsive, and visually stunning.

#### UI Wireframe & Layout Specification

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│  TRADUCCION   [Folder: /Client A/Contracts]  "MSA_Spanish_v2.docx"     [Draft | 89% Avg] │
│  Source: Spanish (auto) ⇄ Target: English (US)    [⚡ 4 Flags Remaining]  [Export ▼] [Save]│
├──────────────────────────────────────────┬─────────────────────────────────────────────┤
│  LEFT PANE: SOURCE TEXT                  │  RIGHT PANE: TRANSLATION & CONFIDENCE STUDIO│
│  [Tabs: Raw Text | File Upload]          │  [Filter: All (24) | Flagged (4) | Verified]│
├──────────────────────────────────────────┼─────────────────────────────────────────────┤
│  1. El contrato entrará en vigor el día  │  1. The contract will enter into force on   │
│     primero de mayo de 2026.             │     May 1st, 2026.        [98% • High] [✓]  │
│                                          │                                             │
│  2. Si una de las partes tira la toalla, │  2. If one of the parties throws in the     │
│     se resolverá por arbitraje.          │     towel, it will be settled by arbitration│
│                                          │     ▲ [48% LOW CONFIDENCE] [!] [Review]     │
│                                          │     ┌─────────────────────────────────────┐ │
│                                          │     │ Why flagged: Idiom 'tirar la toalla'│ │
│                                          │     │ informal for legal contract context.│ │
│                                          │     │ Alternatives:                       │ │
│                                          │     │ • [Formal]: "...withdraws or cedes" │ │
│                                          │     │ • [Legal]: "...unilaterally aban-   │ │
│                                          │     │   dons performance..."              │ │
│                                          │     │ [Accept Formal] [Accept Legal] [Edit]│ │
│                                          │     └─────────────────────────────────────┘ │
│                                          │                                             │
│  3. Las partes se someten a los juzgados │  3. The parties submit to the courts of     │
│     de Madrid capital.                   │     Madrid capital.       [92% • High] [✓]  │
├──────────────────────────────────────────┴─────────────────────────────────────────────┤
│  Keyboard shortcuts: [Ctrl+Enter: Verify & Next] [Ctrl+F: Jump to Next Flag] [Esc: Close]│
└────────────────────────────────────────────────────────────────────────────────────────┘
```

#### Design System & Aesthetic Tokens
- **Color Palette**:
  - Dark Mode: Slate/Zinc deep obsidian (`#09090b`), surface `#18181b`, border `#27272a`.
  - Light Mode: Off-white canvas (`#fafafa`), pure white card surfaces (`#ffffff`), subtle borders (`#e4e4e7`).
  - **Confidence Badges**:
    - **High ($\ge 85\%$)**: Subtle Emerald (`#10b981`), `bg-emerald-500/10 text-emerald-400 border-emerald-500/20`.
    - **Medium ($65\% - 84\%$)**: Warm Amber (`#f59e0b`), `bg-amber-500/10 text-amber-400 border-amber-500/20`.
    - **Low ($< 65\%$, Flagged)**: Vivid Rose/Coral (`#f43f5e`), `bg-rose-500/15 text-rose-400 border-rose-500/30 animate-pulse-subtle`.
- **Typography**: `Inter` or `Geist Sans` for clean UI readability; `JetBrains Mono` for segment identifiers and metadata.
- **Split Pane Mechanics**: `react-resizable-panels` allowing the user to resize the left and right split with persisted ratio.
- **Synchronized Scrolling**: Dual observer hook syncing scroll positions between matching segment cards.

---

### Component 4: Google Drive-Style File & Folder Management

Translators organize projects by client, domain, or language pair. The workspace acts as a centralized cloud hub.

```mermaid
graph LR
    Root[My Workspace] --> ClientA[Folder: Acme Corp]
    Root --> ClientB[Folder: Horizon Legal]
    Root --> QuickDocs[Loose Documents]
    ClientA --> Q1Trans[Folder: Q1 Financials]
    Q1Trans --> Doc1[Doc: Balance_Sheet_2026.docx - 96%]
    Q1Trans --> Doc2[Doc: Auditor_Report.pdf - 84% 3 Flags]
    ClientB --> Doc3[Doc: Patent_Filing_JP.txt - 99%]
```

#### Workspace Features:
1. **Breadcrumb Navigation**: Seamless path tracking (`Home > Acme Corp > Q1 Financials > Balance_Sheet.docx`).
2. **Dual View Modes**:
   - **Grid View**: Visual cards displaying document thumbnail, language pill (`ES → EN`), completion progress circle, and flag count pill.
   - **List View**: Dense, sortable table (Title, Language Pair, Status, Average Confidence, Flags, Last Modified, Size).
3. **Filtering & Sorting**:
   - Quick filters: `Needs Review (has flags)`, `Drafts`, `Completed`, `Favorites`.
   - Search: Full-text search across titles and source/target segment contents.
4. **Folder Management**:
   - Create new folder with custom color tag.
   - Drag-and-drop documents into folders.
   - Right-click context menu (Rename, Move, Duplicate, Download Translation, Move to Trash).
5. **Trash & Recovery**: Soft deletion mechanism allowing users to restore mistakenly deleted translations within 30 days.

---

### Component 5: Document Parsing & Multi-Format Ingestion

Translators deal with diverse file formats. The parser abstracts away format quirks into clean segment arrays:

| Format | Parsing Library | Strategy |
|---|---|---|
| **Plain Text (`.txt`)** | Native Node Stream | Paragraph & sentence chunking |
| **Markdown (`.md`)** | `remark` / `unified` | AST parsing to preserve headings, links, bold/italics markers without translating syntax |
| **Word (`.docx`)** | `mammoth` & `docx` | Extract paragraphs while indexing style hierarchy for re-assembly upon export |
| **PDF (`.pdf`)** | `unpdf` / Gemini Vision | Layout-aware text extraction with reading order preservation |
| **Subtitles (`.srt`, `.vtt`)** | `subtitle` | Preserves timecodes `00:01:20 --> 00:01:24`, translating only the payload text |

#### Re-Export Pipeline:
The user can export their completed work at any time in:
1. **Matching Original Format** (e.g., download translated `.docx` or `.srt` with preserved formatting).
2. **Bilingual Table (CSV / XLSX)**: Column A (Source), Column B (Target), Column C (Confidence Score), Column D (Human Verified Status).
3. **Clean PDF Summary**: Professional translation audit report.

---

### Component 6: User Authentication & Security

- **Provider**: Supabase Auth (GoTrue) or Auth.js (NextAuth).
- **Authentication Methods**:
  - Email + Password with secure reset flows.
  - Magic Link (passwordless email login).
  - Social OAuth: Google Sign-In & GitHub.
- **Security & Data Privacy**:
  - RLS policies ensure User A can never query or manipulate User B's documents or folders.
  - Documents and segments encrypted at rest in PostgreSQL.
  - Zero-retention AI option: Prompts sent to Gemini API have explicit flags to prevent using customer proprietary translation texts for model training.

---

## File Structure Plan

```
traduccion/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   └── layout.tsx
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx                # Dashboard navigation & sidebar
│   │   │   ├── workspace/
│   │   │   │   ├── page.tsx              # Drive-style file explorer root
│   │   │   │   └── [folderId]/page.tsx   # Sub-folder view
│   │   │   ├── editor/
│   │   │   │   └── [documentId]/page.tsx # Dual-Pane Translation Studio
│   │   │   └── settings/page.tsx
│   │   ├── api/
│   │   │   ├── translate/
│   │   │   │   ├── stream/route.ts       # SSE streaming translation endpoint
│   │   │   │   └── route.ts
│   │   │   ├── upload/route.ts           # File upload & document parser
│   │   │   └── export/[docId]/route.ts   # Document exporter (.docx, .pdf, .srt)
│   │   ├── layout.tsx
│   │   └── page.tsx                      # Modern Landing / Intro page
│   ├── components/
│   │   ├── editor/
│   │   │   ├── dual-pane-editor.tsx      # Core split-screen container
│   │   │   ├── source-pane.tsx           # Left pane (text/file preview)
│   │   │   ├── target-pane.tsx           # Right pane (interactive editor)
│   │   │   ├── segment-card.tsx          # Segment with confidence indicator
│   │   │   ├── flag-inspector-popover.tsx# Popover showing reasoning & alternatives
│   │   │   ├── confidence-badge.tsx      # Color-coded metric tag
│   │   │   └── editor-toolbar.tsx        # Language selector, counters, export
│   │   ├── workspace/
│   │   │   ├── file-explorer.tsx         # Main Drive-like explorer
│   │   │   ├── folder-tree.tsx           # Sidebar folder navigation
│   │   │   ├── document-card.tsx         # Grid view item with confidence ring
│   │   │   ├── document-table.tsx        # List view table
│   │   │   ├── breadcrumb-nav.tsx
│   │   │   ├── upload-modal.tsx          # Drag-and-drop file ingestion modal
│   │   │   └── context-menu.tsx          # File/Folder actions
│   │   └── ui/                           # shadcn/ui components (dialog, dropdown, etc.)
│   ├── lib/
│   │   ├── ai/
│   │   │   ├── translator.ts             # Gemini translation + confidence logic
│   │   │   ├── prompts.ts                # Quality rubric prompts
│   │   │   └── segmenter.ts              # Intl.Segmenter helper
│   │   ├── parsers/
│   │   │   ├── docx-parser.ts
│   │   │   ├── pdf-parser.ts
│   │   │   └── srt-parser.ts
│   │   ├── exporters/
│   │   │   ├── docx-exporter.ts
│   │   │   └── pdf-exporter.ts
│   │   ├── db/
│   │   │   └── prisma.ts                 # Database client
│   │   └── supabase/
│   │       ├── client.ts                 # Browser client
│   │       └── server.ts                 # Server client with RLS
│   └── types/
│       ├── document.ts
│       ├── segment.ts
│       └── workspace.ts
├── prisma/
│   └── schema.prisma
├── public/
│   └── assets/
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── README.md
```

---

## Phased Implementation Roadmap

### Phase 1: Foundation & Design System Setup
- Initialize Next.js 15 with App Router, TypeScript, and Tailwind CSS.
- Configure shadcn/ui design tokens: neutral dark/light palettes, accent rose/amber/emerald states.
- Set up Prisma ORM and Supabase local/remote PostgreSQL instance with migrations.

### Phase 2: Authentication & Multi-Tenant Workspace
- Implement Supabase Auth (Email + Google OAuth) with protected route middleware.
- Build the Google Drive-style File Explorer:
  - Nested folder creation and navigation with breadcrumb updates.
  - Document listing in Grid view and List view with sorting/filtering.
  - Document creation modal (Title, Source Language, Target Language, File Upload / Raw Paste).

### Phase 3: AI Translation & Confidence Scoring Engine
- Integrate Google GenAI SDK (`gemini-2.5-flash`).
- Implement sentence segmentation pipeline (`Intl.Segmenter`).
- Build structured evaluation prompt returning translation, composite confidence score ($0.0 - 1.0$), flag boolean, uncertainty explanation, and alternative candidates.
- Implement Server-Sent Events (SSE) route to stream segments into the client in real-time.

### Phase 4: Dual-Pane Translation Studio
- Construct resizable split-pane editor (`react-resizable-panels`).
- Build Left Pane: Segmented source text with line indexing and raw-text preview.
- Build Right Pane: Live editable segments with real-time confidence color badges.
- Create Flag Inspector: Clicking a flagged segment reveals reasons and alternatives; clicking an alternative instantly populates the editor.
- Add sync-scroll tracking between left and right panes.

### Phase 5: File Parsers & Document Exporters
- Integrate `.docx`, `.pdf`, `.txt`, and `.srt` file parsing upon upload.
- Implement file export functionality (download translated `.docx`, `.pdf`, `.txt`, or `.json` bilingual export).

### Phase 6: Polish, Shortcuts & Version History
- Add keyboard navigation (`Ctrl+Enter` to verify and jump to next, `Alt+N` for next flag).
- Document version snapshots (restore previous translations).
- Document overview statistics (Total Words, Average Document Confidence, Human Verified %).

---

## Verification Plan

### Automated Tests
1. **Unit Tests (Vitest)**:
   - `src/lib/ai/segmenter.test.ts`: Verify sentence segmentation across English, Spanish, German, French, and Japanese edge cases.
   - `src/lib/parsers/docx-parser.test.ts`: Test paragraph and style extraction.
   - `src/lib/parsers/srt-parser.test.ts`: Test timecode preservation during translation.
2. **Integration Tests**:
   - `api/translate/stream`: Test SSE streaming response, payload shape matching `SegmentTranslationSchema`.
   - Database operations: Verify RLS prevents User B from reading User A's folders and documents.
3. **End-to-End Tests (Playwright)**:
   - User signs in -> creates folder -> uploads document -> triggers translation -> views flagged segments -> modifies low-confidence segment -> exports translated document.

### Manual Verification Checklist
1. **Confidence & Flagging**:
   - Input a Spanish idiom (e.g., *"Se armó la de San Quintín"* or *"Tomar el pelo"*). Verify the AI flags it with low confidence ($< 65\%$), explains the idiom, and provides 2+ valid alternatives.
   - Input standard unambiguous text (e.g., *"The meeting will start at 10 AM"*). Verify confidence is $> 90\%$ and no flag is raised.
2. **Dual-Pane Experience**:
   - Verify smooth scrolling in Left Pane keeps corresponding Right Pane segment centered.
   - Edit a target segment; verify local state updates immediately, and auto-saves to backend.
3. **Drive-Style Organization**:
   - Create folders, move documents between folders, search by keyword, verify trash and restore functions.
