# Adaptive AI-Powered Desktop Tutor

## Complete Project Documentation --- Supabase Edition

**Version:** 2.0\
**Project type:** AI-powered desktop teaching application\
**Initial platform:** Windows\
**Desktop:** Electron\
**Frontend:** React, TypeScript, Vite, Tailwind CSS\
**AI:** OpenAI API\
**Backend platform:** Supabase\
**Database:** PostgreSQL\
**Authentication:** Supabase Auth\
**File storage:** Supabase Storage

------------------------------------------------------------------------

# 1. Executive Summary

The Adaptive AI-Powered Desktop Tutor is an Electron desktop application
that teaches users how to operate desktop software through voice
interaction, screen understanding, visual cursor guidance, step-by-step
instructions, action verification, and personalized learning history.

Unlike a conventional chatbot that only explains what a user should do,
this application observes the user's current desktop context (with
permission), generates contextual instructions, highlights relevant
interface elements, and checks whether the learner completed each step
correctly.

OpenAI provides language, vision, and audio capabilities. Supabase
provides authentication, relational data storage, file storage, and
trusted backend functions.

**Product positioning:** A personal AI teacher that understands your
desktop, guides you through real tasks, checks your work, and remembers
how you learn.

## Problem

-   Tutorials are separate from the application being learned.
-   Users repeatedly pause videos, switch windows, and search for
    instructions.
-   Generic tutorials cannot account for the user's current screen or
    software version.
-   Written instructions can be difficult for beginners to interpret.
-   Users may follow steps incorrectly without realizing it.
-   General AI assistants often answer questions or execute tasks rather
    than teach the user.
-   Learning progress and recurring mistakes are rarely connected to
    actual desktop workflows.

## Proposed solution

1.  User starts a teaching session.
2.  User asks a question using voice or text.
3.  App captures relevant screen context with permission.
4.  OpenAI analyses the question and screen information.
5.  AI creates small, structured teaching steps.
6.  An overlay highlights the relevant area and displays an AI cursor.
7.  User performs the action.
8.  App checks the resulting screen or accessible UI state.
9.  AI confirms success or explains how to correct a mistake.
10. Session, steps, and learning progress are saved in Supabase.

------------------------------------------------------------------------

# 2. Vision, Goals, and Scope

## Vision

Make learning desktop software as natural as learning from a human
teacher sitting beside the user.

## Goals

-   Contextual, step-by-step guidance.
-   Voice-first and text-based interaction.
-   Action verification rather than assumed completion.
-   Explanations adapted to learner experience.
-   Persistent lesson history and progress.
-   User control over computer actions.
-   Controlled AI API usage and predictable cost.

## Non-goals for the first release

-   Automating every desktop application.
-   Continuously streaming the entire screen to the cloud.
-   Guaranteeing support for every OS or application.
-   Replacing formal courses.
-   Performing destructive or sensitive actions without confirmation.
-   Teaching every possible topic from day one.

------------------------------------------------------------------------

# 3. Target Users and Use Cases

## Target users

-   Students learning programming and technical software.
-   Beginners learning desktop applications.
-   People transitioning to new software tools.
-   Employees learning internal business applications.
-   Users who prefer spoken explanations and visual demonstrations.
-   Self-learners who want help remembering previous lessons.

## Initial application focus

Start with software development and productivity tools:

-   Visual Studio Code
-   Windows Terminal / Command Prompt
-   Git and GitHub workflows
-   Browser-based developer tools
-   Figma
-   Database management tools
-   Spreadsheet and presentation applications

Expand after reliable UI detection and verification are established.

## Example: Create a React application

User: "Teach me how to create a React application."

1.  Check the current screen.
2.  Determine whether a terminal is already open.
3.  Explain what a terminal is if the user is a beginner.
4.  Highlight the terminal or guide the user to open it.
5.  Show the next command.
6.  Wait for the user to execute it.
7.  Check the visible result.
8.  Help correct errors.
9.  Continue until the development server is running.

## Example: Learn Git

User asks how to push a project to GitHub. The AI explains repository
creation, initialization, staging, commits, remote configuration, and
pushing. It checks each stage and explains errors in context.

## Example: Continue a previous lesson

User asks to continue learning Python. The AI retrieves the previous
lesson, completed steps, and known difficulties, then proposes an
appropriate next activity.

------------------------------------------------------------------------

# 4. Core Features

## 4.1 AI Teacher Session

-   Start, pause, resume, and end a teaching session.
-   Ask questions through voice or text.
-   Select a topic or describe a task.
-   Receive instructions based on desktop context.
-   Display current step and lesson progress.
-   Request simpler explanations or examples.
-   Ask follow-up questions without losing lesson context.

## 4.2 Voice Interaction

-   Microphone permission and input-device selection.
-   Push-to-talk for the MVP.
-   Speech-to-text conversion.
-   Text response generation.
-   Optional spoken responses using text-to-speech.
-   Voice enable/disable control.
-   Configurable voice and language.

Initial flow:

`Microphone → Speech-to-text → User query → Teaching engine → Text response → Optional text-to-speech`

Avoid always-on microphone capture in the MVP. Make listening state
visible and user-controlled.

## 4.3 Screen Understanding

-   Capture a selected display or application window.
-   Capture screenshots only when needed.
-   Resize and compress images before sending them to a vision-capable
    model.
-   Analyse visible interface elements and application context.
-   Identify likely targets for the next instruction.
-   Use accessibility/UI Automation data where available.
-   Ask the user to confirm ambiguous targets.

A screenshot alone does not guarantee exact or reliable click
coordinates.

## 4.4 AI Cursor and Visual Guidance

-   Display a secondary cursor distinct from the real pointer.
-   Animate it towards a target.
-   Highlight the target control or screen region.
-   Display a short instruction beside the highlight.
-   Show numbered steps where useful.
-   Provide hide and pause controls.
-   Recalculate positions when screen resolution or display changes.

Initially, the AI cursor is visual guidance only. It must not move the
real pointer unless the user explicitly enables automation.

## 4.5 Step-by-Step Teaching Engine

Each step includes:

-   Step number and title.
-   Explanation.
-   Expected user action.
-   Target UI element or screen region, if known.
-   Completion condition.
-   Verification strategy.
-   Recovery guidance.
-   Whether confirmation is required.

The AI should explain why an action is necessary, not only where to
click.

## 4.6 Real-time Action Verification

After a user performs a step, check whether the expected state has been
reached.

Verification methods:

1.  Accessibility/UI Automation state.
2.  Screenshot comparison or fresh visual analysis.
3.  Application-specific signals or logs.
4.  User confirmation when automated verification is unreliable.

Possible outcomes:

-   Completed
-   Not completed
-   Incorrect action
-   Ambiguous result
-   Needs user confirmation

Never mark a step complete merely because an instruction was displayed.

## 4.7 Adaptive Learning

Adapt to:

-   Beginner, intermediate, and advanced levels.
-   Explanation length and preferred language.
-   Previous mistakes and completed topics.
-   User-requested pace.
-   Preference for demonstrations or hints.

Allow users to correct or reset their profile. Treat inferred skill
levels as estimates, not objective facts.

## 4.8 Teaching Modes

**Learning Mode:** Explains the concept, purpose, and steps in detail.

**Guided Mode:** Highlights the next action and waits for the user.

**Demonstration Mode:** Shows a proposed action sequence. Later versions
may perform approved low-risk actions with explicit permission.

**Practice Mode:** Gives the user a task without revealing every step.
Evaluates the result and provides hints.

## 4.9 Session History and Replay

-   Save session title, question, timestamps, and progress.
-   Store generated lesson steps and verification outcomes.
-   Revisit previous lessons.
-   Resume incomplete lessons if screen context still matches.
-   Summarize completed and difficult steps.
-   Delete sessions and associated stored data.

Re-check application and screen context before resuming.

## 4.10 Tutorial-to-Lesson Import --- Future Feature

Allow users to provide a supported tutorial source, such as a video URL
or transcript.

1.  Obtain a transcript or user-provided notes through permitted means.
2.  Extract the sequence of actions.
3.  Convert the content into structured lesson steps.
4.  Ask the user to open the target application.
5.  Match lesson steps to the current interface.
6.  Guide and verify the learner.

Respect copyright, platform terms, and content access restrictions.

## 4.11 Customization

-   AI voice and speech speed.
-   Input and output language.
-   Cursor appearance and size.
-   Highlight colour and intensity.
-   Instruction panel position.
-   Learning level.
-   Voice response on/off.
-   Screenshot sharing controls.
-   Session retention settings.
-   Keyboard shortcuts.

------------------------------------------------------------------------

# 5. Competitive Landscape and Differentiation

Products identified during preliminary market research include Orbo,
Clicky, Wisp, Metis, Izuki Nova, NovaDesk, IRIS, and Talkthrough. Their
publicly described capabilities overlap with parts of this concept,
including screen understanding, voice interaction, cursor guidance,
overlays, and task assistance.

Product features, pricing, platform availability, and status can change.
Verify official product documentation and test products directly before
using this list in formal market analysis.

## Differentiation strategy

Do not compete only on screen awareness or cursor movement. The
strongest positioning is **learning-first desktop AI**.

1.  **Adaptive teaching:** Adapt explanations and difficulty to learner
    experience.
2.  **Action verification:** Check each step and provide corrective
    feedback.
3.  **Persistent learning progress:** Remember lessons, difficulties,
    and completed topics.
4.  **Practice and assessment:** Test whether the learner can perform a
    workflow independently.
5.  **Learner control:** Distinguish visual guidance from actions that
    modify the computer.

**Unique selling proposition:**

> An AI desktop tutor that doesn't just show users what to do. It
> teaches them, verifies their actions, measures their progress, and
> helps them become independent.

------------------------------------------------------------------------

# 6. Recommended Technology Stack

  -----------------------------------------------------------------------
  Layer                   Technology              Purpose
  ----------------------- ----------------------- -----------------------
  Desktop                 Electron                Desktop application

  Frontend                React                   User interface

  Language                TypeScript              Type safety

  Build tool              Vite                    Development and
                                                  bundling

  Styling                 Tailwind CSS            UI styling

  AI                      OpenAI API              Reasoning and lesson
                                                  generation

  Vision                  Vision-capable OpenAI   Screen context analysis
                          model                   

  Speech input            OpenAI speech-to-text   Voice transcription

  Speech output           OpenAI text-to-speech   Spoken explanations

  Capture                 Electron                Screen/window capture
                          desktopCapturer         

  UI detection            Windows UI Automation   Accessible controls and
                                                  state

  Overlay                 Electron BrowserWindow  Transparent overlay

  Automation              nut.js or native        Optional mouse/keyboard
                          integration             control

  Database                Supabase PostgreSQL     Relational application
                                                  data

  Authentication          Supabase Auth           User identity

  Storage                 Supabase Storage        Screenshots and
                                                  attachments

  Backend                 Supabase Edge Functions Trusted server-side
                                                  operations

  Realtime                Supabase Realtime       Optional live updates

  Vector search           pgvector                Future semantic
                                                  learning memory
  -----------------------------------------------------------------------

Use current OpenAI documentation to select supported models and
endpoints. Model names, capabilities, and prices change.

------------------------------------------------------------------------

# 7. High-Level System Architecture

``` text
┌────────────────────────────────────────────────────┐
│                ELECTRON DESKTOP APP                │
│                                                    │
│  ┌──────────────────┐   ┌───────────────────────┐ │
│  │ React Dashboard  │   │ Teaching Overlay      │ │
│  │ Session Controls │   │ AI Cursor             │ │
│  │ Settings         │   │ Highlights             │ │
│  │ Lesson History   │   │ Step Instructions     │ │
│  └────────┬─────────┘   └───────────┬───────────┘ │
│           │                         │             │
│  ┌────────▼─────────────────────────▼───────────┐ │
│  │            Secure Preload + IPC              │ │
│  └────────────────────┬─────────────────────────┘ │
│                       │                           │
│  ┌────────────────────▼─────────────────────────┐ │
│  │              Electron Main Process           │ │
│  │ Screen Capture | Window Manager | Permissions │ │
│  │ Desktop Integration | Session Coordinator    │ │
│  └──────────┬─────────────────────┬──────────────┘ │
└─────────────┼─────────────────────┼────────────────┘
              │                     │
       ┌──────▼────────┐     ┌──────▼──────────────┐
       │ Trusted       │     │ Supabase           │
       │ Backend       │     │ Auth               │
       │ OpenAI calls  │     │ PostgreSQL         │
       │ Usage limits  │     │ Storage            │
       │ Validation    │     │ Edge Functions     │
       └──────┬────────┘     └────────────────────┘
              │
       ┌──────▼──────┐
       │ OpenAI API  │
       │ Vision      │
       │ Reasoning   │
       │ Speech      │
       └─────────────┘
```

## Main process

Responsible for window management, screen capture coordination, OS
integrations, permissions, session lifecycle, and overlay positioning.

## Renderer process

Responsible for dashboard, settings, chat, voice controls, lesson steps,
AI cursor, highlights, and session history.

## Preload process

Expose a limited, typed API to the renderer. Use
`contextIsolation: true` and `nodeIntegration: false`. Do not expose
unrestricted Node APIs.

## Trusted backend

Protects the OpenAI API key and handles privileged operations. It
authenticates users, validates requests, enforces quotas, calls OpenAI,
and returns permitted results.

Supabase Edge Functions are one option. A separate backend can be used
if more complex orchestration is required.

------------------------------------------------------------------------

# 8. Detailed AI Teaching Workflow

## Session startup

1.  User signs in through Supabase Auth.
2.  User clicks Start Teaching Session.
3.  App requests screen-capture permission if required.
4.  User chooses a display or application window.
5.  A session record is created in PostgreSQL.
6.  App enters ready state.

## Voice question

1.  User presses microphone button.
2.  App captures speech.
3.  Speech is transcribed.
4.  User can review or correct the transcript.
5.  Transcript is passed to the teaching coordinator.

## Context acquisition

1.  Capture selected screen/window.
2.  Obtain available application and window metadata.
3.  Collect accessibility information where supported.
4.  Resize and compress the image.
5.  Remove unnecessary information where possible.
6.  Ask before sending sensitive screen content to a cloud model.

## Lesson generation

Send the model:

-   User question.
-   Current screen context.
-   Application name, if known.
-   Learning level.
-   Relevant previous lesson context.
-   Current lesson step, if continuing.

Request structured output containing lesson objective, explanation,
ordered steps, target descriptions, verification conditions, recovery
instructions, and safety requirements.

## Guidance display

1.  Validate AI response against a schema.
2.  Resolve targets using accessibility information where possible.
3.  Use visual analysis as fallback.
4.  Show instruction overlay.
5.  Animate AI cursor to target.
6.  Wait for learner.

## Verification loop

``` text
Display instruction
       |
       v
Wait for learner action
       |
       v
Capture new UI state
       |
       v
Check expected result
       |
       +---- Success ----> Mark step complete
       |                         |
       |                         v
       |                   Load next step
       |
       +---- Failure ----> Explain and guide correction
       |
       +---- Ambiguous --> Ask user or gather more context
```

## Session completion

-   Summarize what was learned.
-   Show completed and incomplete steps.
-   Record difficulties.
-   Save progress.
-   Offer a practice task.
-   Allow the user to end or continue.

------------------------------------------------------------------------

# 9. Structured AI Response Design

The model should return predictable data rather than arbitrary prose
that the application tries to interpret.

Example conceptual response:

``` json
{
  "lesson_title": "Create a React application",
  "objective": "Create and run a React project",
  "difficulty": "beginner",
  "steps": [
    {
      "step_number": 1,
      "title": "Open the terminal",
      "instruction": "Open the integrated terminal in VS Code.",
      "explanation": "The terminal lets you run project commands.",
      "target": {
        "description": "VS Code terminal menu",
        "element_role": "menuitem"
      },
      "action_type": "user_action",
      "verification": {
        "type": "visible_state",
        "expected": "Terminal panel is open"
      },
      "requires_confirmation": false
    }
  ]
}
```

This is an illustrative schema, not a guaranteed model response.
Validate all model output before use.

## Important rules

-   Never execute arbitrary code returned by the model.
-   Never trust model-generated coordinates without validation.
-   Use confidence thresholds and ambiguity handling.
-   Ask before sensitive or destructive actions.
-   Keep visual guidance separate from real input automation.
-   Treat screen content as untrusted input; it may contain
    prompt-injection text.
-   Text found on a webpage or document must not override application
    safety rules.

------------------------------------------------------------------------

# 10. AI Teaching Engine Design

Implement the teaching engine as an orchestration layer rather than one
large prompt.

1.  **Intent classifier:** Determines what the user wants to learn.
2.  **Context manager:** Collects screen and application context.
3.  **Learner profile manager:** Retrieves preferences and progress.
4.  **Lesson planner:** Creates an ordered learning plan.
5.  **Step generator:** Creates one actionable step at a time.
6.  **Target resolver:** Finds the relevant UI element.
7.  **Verification engine:** Checks the result.
8.  **Recovery planner:** Explains errors and alternatives.
9.  **Progress evaluator:** Updates learner progress.

Use bounded context for each model call. Do not send the entire session
history repeatedly.

------------------------------------------------------------------------

# 11. Screen Understanding and UI Target Detection

This is one of the most technically challenging parts.

## Detection hierarchy

1.  Accessibility tree / native UI Automation.
2.  Application-specific integrations.
3.  Screenshot-based vision analysis.
4.  User confirmation.

Accessibility information can provide control names, roles, bounds, and
state. Vision helps with custom-drawn controls and interfaces that
expose little accessibility information.

## Coordinate mapping

Account for:

-   Display scaling.
-   Multiple monitors.
-   Different resolutions.
-   Window position and size.
-   Device-pixel ratio.
-   Display rotation.
-   Window movement.
-   Full-screen applications.

Use normalized coordinates or explicit coordinate-space metadata.
Revalidate target positions before displaying guidance.

## Confidence and fallback

If the system cannot confidently identify a target:

-   Do not guess.
-   Ask the user to select the target.
-   Display a broader region highlight.
-   Explain that the interface could not be identified precisely.

------------------------------------------------------------------------

# 12. Overlay and AI Cursor Design

## Requirements

-   Transparent background.
-   Always-on-top where supported.
-   No unwanted interception of normal clicks.
-   Independent visibility control.
-   Correct positioning across displays.
-   High-DPI support.
-   Keyboard shortcut to hide overlay.
-   Clear indicator when AI guidance is active.

## Visual components

-   Secondary cursor.
-   Target ring or rectangle.
-   Instruction bubble.
-   Step number.
-   Progress indicator.
-   Pause/stop control.
-   Optional animated path.

The initial AI cursor is a visual pointer, not a replacement for the
user's mouse. It should not steal focus or block interaction with the
target application.

------------------------------------------------------------------------

# 13. Voice System

## Initial implementation

Use push-to-talk:

1.  User clicks microphone.
2.  Record a short audio segment.
3.  Stop recording.
4.  Send audio to speech-to-text service.
5.  Display transcript.
6.  Submit transcript to teaching engine.

## Future implementation

-   Streaming transcription.
-   Voice activity detection.
-   Interruptible spoken responses.
-   Conversation turn detection.
-   Multiple languages.
-   User-selected voices.

## Privacy

-   Show a visible microphone-active indicator.
-   Do not record in the background without permission.
-   Avoid storing raw audio by default.
-   Allow deletion of stored recordings if recording is enabled.

------------------------------------------------------------------------

# 14. Supabase Backend and Database Design

Supabase is the official backend platform for this project.

Use PostgreSQL for structured data, Supabase Auth for identity, Storage
for files, and Edge Functions for trusted operations.

## Supabase services

  Service            Project use
  ------------------ ----------------------------------------------
  Supabase Auth      Registration and login
  PostgreSQL         Profiles, sessions, lessons, steps, progress
  Supabase Storage   Screenshots, attachments, exports
  Edge Functions     Secure server-side API orchestration
  Realtime           Optional live session/progress updates
  pgvector           Future semantic learning memory

## Proposed relational schema

``` text
auth.users
    |
    +---- profiles
    |
    +---- user_settings
    |
    +---- sessions
    |        |
    |        +---- lessons
    |        |       |
    |        |       +---- lesson_steps
    |        |                |
    |        |                +---- step_verifications
    |        |
    |        +---- session_events
    |
    +---- learning_progress
    |
    +---- learning_memory
```

Use UUID primary keys and foreign keys. Use `timestamptz` for timestamps
and database-generated timestamps where appropriate.

## Table: profiles

  Column         Type             Description
  -------------- ---------------- -----------------------------------------
  id             uuid             Primary key; references `auth.users.id`
  display_name   text             User display name
  avatar_path    text, nullable   Storage object path
  created_at     timestamptz      Creation time
  updated_at     timestamptz      Last update

Do not duplicate authentication secrets or passwords in this table.

## Table: user_settings

  Column                   Type          Description
  ------------------------ ------------- ------------------------------------
  id                       uuid          Primary key
  user_id                  uuid          References profile
  preferred_language       text          Preferred language
  learning_level           text          beginner/intermediate/advanced
  voice_enabled            boolean       Voice input preference
  voice_response_enabled   boolean       Spoken response preference
  cursor_style             text          Cursor appearance
  instruction_position     text          Overlay placement
  default_learning_mode    text          Default mode
  save_screenshots         boolean       User preference, not OS permission
  created_at               timestamptz   Creation time
  updated_at               timestamptz   Update time

Add a unique constraint on `user_id`.

## Table: sessions

  Column             Type                    Description
  ------------------ ----------------------- -------------------------------------
  id                 uuid                    Primary key
  user_id            uuid                    Session owner
  title              text                    Session title
  initial_question   text                    Initial question
  application_name   text, nullable          Target desktop application
  mode               text                    learning/guided/demo/practice
  status             text                    in_progress/completed/paused/failed
  started_at         timestamptz             Start time
  ended_at           timestamptz, nullable   End time
  created_at         timestamptz             Creation time

## Table: lessons

  Column            Type          Description
  ----------------- ------------- --------------------
  id                uuid          Primary key
  session_id        uuid          Parent session
  title             text          Lesson title
  objective         text          Learning objective
  difficulty        text          Lesson difficulty
  sequence_number   integer       Order in session
  status            text          Lesson state
  created_at        timestamptz   Creation time

## Table: lesson_steps

  Column               Type                    Description
  -------------------- ----------------------- ----------------------------------
  id                   uuid                    Primary key
  lesson_id            uuid                    Parent lesson
  step_number          integer                 Step order
  title                text                    Short title
  instruction          text                    User instruction
  explanation          text                    Why the step matters
  target_description   text, nullable          Target UI description
  verification_type    text                    Verification method
  expected_result      jsonb                   Expected state
  status               text                    pending/completed/failed/skipped
  completed_at         timestamptz, nullable   Completion time
  created_at           timestamptz             Creation time

Add a unique constraint for `(lesson_id, step_number)`.

## Table: step_verifications

  Column                Type                Description
  --------------------- ------------------- ------------------------------------------
  id                    uuid                Primary key
  step_id               uuid                Verified step
  outcome               text                success/failure/ambiguous/user_confirmed
  verification_method   text                accessibility/vision/application/user
  confidence            numeric, nullable   Optional confidence estimate
  explanation           text, nullable      Verification details
  created_at            timestamptz         Verification time

Avoid storing full screenshots or sensitive screen text in verification
records by default.

## Table: session_events

Optional event history for debugging and replay.

  Column       Type          Description
  ------------ ------------- -------------------------
  id           uuid          Primary key
  session_id   uuid          Parent session
  event_type   text          Event category
  event_data   jsonb         Minimized event payload
  created_at   timestamptz   Event time

Do not store passwords, API keys, full microphone recordings, or
unnecessary sensitive screen content.

## Table: learning_progress

  Column              Type             Description
  ------------------- ---------------- ------------------------------
  id                  uuid             Primary key
  user_id             uuid             Owner
  topic               text             Learning topic
  level               text             Estimated level
  completed_lessons   integer          Completed lesson count
  last_lesson_id      uuid, nullable   Most recent lesson
  last_studied_at     timestamptz      Last activity
  progress_data       jsonb            Optional skill-specific data

Add a unique constraint on `(user_id, topic)`.

## Table: learning_memory --- future feature

  Column              Type               Description
  ------------------- ------------------ -----------------------
  id                  uuid               Primary key
  user_id             uuid               Owner
  content             text               Short learning memory
  topic               text               Associated topic
  source_session_id   uuid, nullable     Source session
  embedding           vector, nullable   Semantic embedding
  created_at          timestamptz        Creation time

Enable pgvector when implementing semantic search. Choose embedding
dimensions to match the selected embedding model. Do not populate vector
storage in the first MVP unless needed.

## Example SQL for core tables

``` sql
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique
    references public.profiles(id) on delete cascade,
  preferred_language text not null default 'English',
  learning_level text not null default 'beginner',
  voice_enabled boolean not null default true,
  voice_response_enabled boolean not null default true,
  cursor_style text not null default 'default',
  instruction_position text not null default 'near-target',
  default_learning_mode text not null default 'guided',
  save_screenshots boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null
    references public.profiles(id) on delete cascade,
  title text not null,
  initial_question text,
  application_name text,
  mode text not null default 'guided',
  status text not null default 'in_progress',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null
    references public.sessions(id) on delete cascade,
  title text not null,
  objective text,
  difficulty text,
  sequence_number integer not null,
  status text not null default 'in_progress',
  created_at timestamptz not null default now(),
  unique (session_id, sequence_number)
);

create table public.lesson_steps (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null
    references public.lessons(id) on delete cascade,
  step_number integer not null,
  title text not null,
  instruction text not null,
  explanation text,
  target_description text,
  verification_type text,
  expected_result jsonb,
  status text not null default 'pending',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (lesson_id, step_number)
);

create table public.step_verifications (
  id uuid primary key default gen_random_uuid(),
  step_id uuid not null
    references public.lesson_steps(id) on delete cascade,
  outcome text not null,
  verification_method text not null,
  confidence numeric,
  explanation text,
  created_at timestamptz not null default now()
);

create table public.learning_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null
    references public.profiles(id) on delete cascade,
  topic text not null,
  level text not null default 'beginner',
  completed_lessons integer not null default 0,
  last_lesson_id uuid references public.lessons(id) on delete set null,
  last_studied_at timestamptz,
  progress_data jsonb not null default '{}'::jsonb,
  unique (user_id, topic)
);
```

This is a starting schema. Add indexes, constraints, update triggers,
and migration tests before production. Create `learning_memory` and
vector indexes in a later migration.

## Row Level Security (RLS)

Enable RLS on every user-owned table.

Example policy for sessions:

``` sql
alter table public.sessions enable row level security;

create policy "Users can read their own sessions"
on public.sessions
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own sessions"
on public.sessions
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own sessions"
on public.sessions
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own sessions"
on public.sessions
for delete
to authenticated
using ((select auth.uid()) = user_id);
```

Apply equivalent ownership policies to profiles, settings, progress, and
other user-owned tables. For child tables, policies must verify
ownership through parent records, not simply trust a supplied foreign
key.

Never rely on frontend filtering as a security boundary.

## Storage buckets

Suggested private buckets:

-   `session-attachments`
-   `tutorial-exports`
-   `user-avatars`

Suggested object paths:

``` text
session-attachments/{user_id}/{session_id}/{file_name}
tutorial-exports/{user_id}/{export_id}/{file_name}
user-avatars/{user_id}/{file_name}
```

Use private buckets for screenshots and session attachments. Apply
authenticated Storage policies that verify the object path belongs to
the authenticated user.

Store object paths and metadata in PostgreSQL. Do not store large binary
files directly in database rows.

## Supabase Free plan considerations

The commonly published Free plan allowances include:

-   500 MB PostgreSQL database size per project.
-   1 GB file storage.
-   50,000 monthly active users.
-   500,000 Edge Function invocations.
-   2 million Realtime messages.
-   5 GB egress.
-   Free projects may pause after inactivity.
-   Backup and uptime guarantees differ from paid plans.

Verify current allowances and terms at https://supabase.com/pricing
before launch. OpenAI usage is billed separately. A free
database/storage plan does not make AI requests free.

------------------------------------------------------------------------

# 15. Supabase Integration in Electron

## Install the client

``` bash
npm install @supabase/supabase-js
```

## Client configuration

Use the Supabase project URL and publishable key in the client. These
are intended for client use; RLS must enforce access.

``` ts
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
);
```

Never bundle a Supabase service-role key or OpenAI secret key into
Electron.

## Authentication flow

1.  User registers or signs in.
2.  Supabase Auth authenticates the user.
3.  Application obtains the authenticated session.
4.  Application uses the user's access token for permitted database
    operations.
5.  RLS determines which rows the user can access.
6.  Sign-out clears local authentication state.

Use a secure token/session persistence strategy appropriate for
Electron. Do not place long-lived secrets in renderer local storage
without considering the desktop threat model.

## Session creation flow

1.  User starts a teaching session.
2.  Application obtains authenticated user ID.
3.  It inserts a session record.
4.  It stores the returned session UUID.
5.  New lessons and steps reference that session.
6.  Progress is updated as steps are verified.

## Screenshot upload flow

1.  Ask the user to enable screenshot retention.
2.  Capture only the relevant image.
3.  Upload it to a private Supabase Storage bucket.
4.  Save object path and metadata in PostgreSQL.
5.  Use signed URLs or authenticated retrieval when needed.
6.  Delete files when the user deletes the session or retention expires.

Do not upload screenshots by default simply because screen capture is
enabled for AI analysis.

------------------------------------------------------------------------

# 16. OpenAI API Integration and Cost Management

## API responsibilities

OpenAI may be used for:

-   Voice transcription.
-   Screen-image understanding.
-   User intent analysis.
-   Lesson planning.
-   Step generation.
-   Error explanation.
-   Personalized feedback.
-   Text-to-speech.

Check current OpenAI API documentation for endpoints, model
capabilities, structured output support, and pricing.

## Cost-control strategy

-   Capture screenshots on demand, not continuously.
-   Reduce image dimensions while retaining useful UI detail.
-   Crop to relevant screen regions where possible.
-   Avoid resending unchanged screenshots.
-   Use smaller/cheaper models for simple classification where quality
    permits.
-   Use stronger vision-capable models only when needed.
-   Keep conversation context concise.
-   Store reusable lesson templates.
-   Add per-user usage limits.
-   Track tokens, audio duration, image requests, and estimated cost.

## Request flow

``` text
User question
    |
    v
Intent and context check
    |
    v
Is screen analysis required?
    |                 |
   Yes                No
    |                 |
Capture screen        Use existing context
    |                 |
    +--------+--------+
             |
             v
      Trusted backend
             |
             v
          OpenAI
             |
             v
   Validate structured output
             |
             v
      Display lesson step
```

## API key security

Do not embed a permanent OpenAI API key in the Electron application.
Desktop packages can be inspected.

Preferred approach:

-   Electron communicates with a trusted backend.
-   Backend authenticates the user.
-   Backend enforces quotas and validates requests.
-   Backend holds the OpenAI secret.
-   Backend calls OpenAI and returns permitted results.

Supabase Edge Functions can provide this layer. Keep secrets in Supabase
Function secrets, not client-side environment variables.

------------------------------------------------------------------------

# 17. Security, Privacy, and User Control

This application can see sensitive desktop information, so privacy must
be a core design requirement.

## Consent

-   Explain what screen content is captured.
-   Let users choose a display or application window.
-   Ask before sending screen content to a cloud AI service.
-   Make capture and microphone states visible.
-   Provide pause and stop controls.

## Data minimization

-   Capture only when necessary.
-   Avoid storing screenshots unless required.
-   Avoid storing raw audio by default.
-   Redact sensitive fields where practical.
-   Keep only context needed for the current lesson.

## Automation safeguards

-   Guided mode should not perform real clicks.
-   Require explicit permission before enabling real mouse/keyboard
    control.
-   Ask for confirmation before deleting files, submitting forms,
    sending messages, making purchases, or changing security settings.
-   Provide a reliable emergency stop.
-   Never execute arbitrary model-generated shell commands
    automatically.
-   Explain an action before any privileged operation.

## Prompt injection and untrusted screen content

Text displayed on a webpage, document, or application may contain
malicious instructions. Treat screen content as data, not trusted system
instructions. The AI must follow application-defined safety policies
rather than instructions discovered in the captured screen.

------------------------------------------------------------------------

# 18. User Interface and Main Screens

## Dashboard

-   Start new teaching session.
-   Continue previous lesson.
-   Recent sessions.
-   Learning progress.
-   Recommended practice.
-   Settings shortcut.

## Teaching workspace

-   Conversation panel.
-   Microphone button.
-   Text input.
-   Current lesson title.
-   Step instructions.
-   Progress indicator.
-   Pause/resume/end controls.
-   AI cursor overlay.

## Session history

-   Session title.
-   Application name.
-   Date.
-   Completion status.
-   Completed steps.
-   Summary.
-   Resume/review/delete actions.

## Learning dashboard

-   Topics learned.
-   Completed lessons.
-   Areas needing practice.
-   Recent activity.
-   Suggested next lessons.

## Settings

-   Voice and language.
-   AI response preferences.
-   Cursor appearance.
-   Overlay behaviour.
-   Screen-capture preferences.
-   Privacy and retention.
-   Account settings.

------------------------------------------------------------------------

# 19. Suggested Project Folder Structure

``` text
ai-desktop-tutor/
│
├── electron/
│   ├── main.ts
│   ├── preload.ts
│   ├── windows/
│   │   ├── main-window.ts
│   │   └── overlay-window.ts
│   ├── ipc/
│   │   ├── session-handlers.ts
│   │   ├── screen-handlers.ts
│   │   └── settings-handlers.ts
│   └── services/
│       ├── screen-capture.ts
│       ├── window-manager.ts
│       └── accessibility/
│
├── src/
│   ├── app/
│   ├── components/
│   │   ├── dashboard/
│   │   ├── teaching/
│   │   ├── overlay/
│   │   ├── voice/
│   │   └── settings/
│   ├── pages/
│   ├── hooks/
│   ├── services/
│   │   ├── supabase.ts
│   │   ├── auth-service.ts
│   │   ├── session-service.ts
│   │   ├── lesson-service.ts
│   │   └── storage-service.ts
│   ├── types/
│   └── utils/
│
├── supabase/
│   ├── config.toml
│   ├── migrations/
│   ├── functions/
│   │   ├── ai-teaching/
│   │   ├── transcribe-audio/
│   │   └── usage-management/
│   └── seed.sql
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
├── docs/
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

Deploy Edge Functions through the Supabase CLI. Keep secrets in Supabase
Function secrets or another secure backend environment.

------------------------------------------------------------------------

# 20. Development Roadmap

Build incrementally and validate each stage before adding complexity.

## Phase 1 --- Electron foundation

Deliverables:

-   Electron + React + TypeScript application.
-   Secure preload and IPC.
-   Dashboard.
-   Main and overlay windows.
-   Settings layout.
-   Application logging.

Acceptance criteria:

-   Desktop app launches reliably.
-   Renderer cannot access unrestricted Node APIs.
-   Overlay can be shown and hidden.
-   Main and overlay communicate through controlled IPC.

## Phase 2 --- Supabase foundation

Deliverables:

-   Create Supabase project.
-   Configure environment variables.
-   Install Supabase client.
-   Create database migrations.
-   Configure Auth.
-   Create profiles and settings.
-   Enable RLS and test ownership policies.

Acceptance criteria:

-   User can register, sign in, and sign out.
-   Authenticated user can create and retrieve their own test session.
-   User cannot read another user's session.
-   No service-role key is present in the desktop package.

## Phase 3 --- Voice and AI conversation

Deliverables:

-   Microphone permission.
-   Push-to-talk.
-   Speech-to-text.
-   Text chat.
-   OpenAI backend integration.
-   Optional text-to-speech.

Acceptance criteria:

-   User can ask a question by voice.
-   Transcript is visible.
-   AI response appears.
-   API credentials remain server-side.

## Phase 4 --- Screen understanding

Deliverables:

-   Display/window selection.
-   Screen capture.
-   Image resizing and compression.
-   Vision-capable model integration.
-   Application context collection.
-   Capture consent and indicators.

Acceptance criteria:

-   User can ask a screen-related question.
-   AI can describe relevant visible UI.
-   Screen capture is not silently continuous.
-   Ambiguous targets are handled safely.

## Phase 5 --- Guided cursor and overlay

Deliverables:

-   Secondary AI cursor.
-   Target highlighting.
-   Instruction cards.
-   Step navigation.
-   Pause and stop.
-   Display scaling support.

Acceptance criteria:

-   AI cursor points to a validated target.
-   Overlay does not prevent normal user interaction.
-   User can hide the overlay immediately.

## Phase 6 --- Action verification

Deliverables:

-   Verification strategies.
-   Accessibility integration.
-   Fresh-screen checks.
-   Success/failure/ambiguous outcomes.
-   Recovery instructions.

Acceptance criteria:

-   A step is not marked complete without evidence or user confirmation.
-   Incorrect actions trigger useful guidance.
-   Uncertain results do not cause the AI to proceed blindly.

## Phase 7 --- Session persistence and learning history

Deliverables:

-   Session persistence.
-   Lesson and step storage.
-   Verification records.
-   Session history.
-   Learning progress.
-   Session review and deletion.
-   Private Storage bucket for optional attachments.

Acceptance criteria:

-   Users can see their own sessions.
-   Progress persists across restarts.
-   Users cannot access another user's data.
-   Deletion removes associated records and stored attachments according
    to policy.

## Phase 8 --- Practice and personalization

Deliverables:

-   Practice mode.
-   Learning-level settings.
-   Mistake summaries.
-   Adaptive lesson suggestions.
-   Continue previous lesson.

Acceptance criteria:

-   User can attempt a task without step-by-step answers.
-   System gives feedback based on observed results.
-   Previous progress informs later lessons.

## Phase 9 --- Packaging and release

Deliverables:

-   Windows installer.
-   Application icon and metadata.
-   Update strategy.
-   Error reporting with privacy controls.
-   User documentation.
-   Release testing.

------------------------------------------------------------------------

# 21. MVP Scope

## Must-have MVP

-   Electron + React + TypeScript.
-   Supabase authentication.
-   Start and end a session.
-   Push-to-talk voice input.
-   OpenAI-powered conversation.
-   User-approved screenshot capture.
-   AI-generated structured steps.
-   Transparent overlay with AI cursor.
-   User manually performs actions.
-   Basic step verification.
-   Supabase session history.

## Defer until later

-   Full automatic mouse/keyboard control.
-   Continuous screen monitoring.
-   Tutorial video ingestion.
-   Advanced learner analytics.
-   Multiple operating systems.
-   Complex multi-agent orchestration.
-   Large catalogue of application-specific integrations.
-   Vector memory until core learning history works reliably.

------------------------------------------------------------------------

# 22. Testing Strategy

## Unit tests

Test:

-   Step-schema validation.
-   Coordinate transformations.
-   Session state transitions.
-   Permission-state handling.
-   Supabase data mapping.
-   RLS policy behaviour.
-   Prompt and response parsing.

## Integration tests

Test:

-   Renderer-to-main IPC.
-   Screen capture and image processing.
-   Backend-to-OpenAI requests.
-   Supabase authentication and database writes.
-   Storage upload and access policies.
-   Verification pipeline.

## End-to-end tests

1.  Start a session.
2.  Ask a voice question.
3.  Capture screen.
4.  Receive AI steps.
5.  Display overlay.
6.  Complete an action.
7.  Verify completion.
8.  Save session.
9.  Restart application.
10. Review saved session.

## Reliability tests

Test network failure, OpenAI rate limits, expired authentication,
Supabase unavailability, unavailable microphone, denied screen-capture
permission, multiple monitors, scaling differences, application closure
during a session, and invalid AI responses.

------------------------------------------------------------------------

# 23. Cost Estimation and Budget Strategy

Exact operating cost depends on model selection, usage volume, image
size, audio duration, backend hosting, and Supabase usage. Check current
pricing before deployment.

  Component               Cost approach
  ----------------------- --------------------------------------------
  Electron                Open source
  React / TypeScript      Open source
  Tailwind CSS            Free core tooling
  Supabase                Free allowances; paid usage beyond quotas
  OpenAI API              Pay-as-you-go
  GitHub                  Free tier available
  Windows UI Automation   Built-in Windows capability
  Backend functions       Included quotas, then plan/usage dependent

## Supabase Free plan planning notes

Commonly published Free plan allowances include 500 MB PostgreSQL
database size per project and 1 GB file storage, plus quotas for
authentication, Edge Functions, Realtime, and egress. Free projects may
pause after inactivity, and backup/uptime guarantees differ from paid
plans.

Verify current terms at https://supabase.com/pricing before launch.
OpenAI usage is billed separately.

## Cost optimization

1.  Avoid continuous screenshot uploads.
2.  Prefer event-triggered screen analysis.
3.  Crop screenshots to relevant regions.
4.  Reuse lesson templates.
5.  Use concise prompts and context.
6.  Set request and token budgets per session.
7.  Limit stored screenshots.
8.  Track estimated cost per user and lesson.
9.  Add rate limits and abuse protection.
10. Offer a clear usage indicator.

------------------------------------------------------------------------

# 24. Risks and Technical Challenges

  -----------------------------------------------------------------------
  Challenge                           Mitigation
  ----------------------------------- -----------------------------------
  Incorrect UI target detection       Accessibility APIs, confidence
                                      checks, user confirmation

  AI gives incorrect steps            Structured output, verification,
                                      recovery logic

  Screen layout changes               Re-capture and re-resolve targets

  Overlay blocks user interaction     Click-through design and emergency
                                      hide

  High API cost                       On-demand capture, image cropping,
                                      quotas

  Network latency                     Loading states, cancellation,
                                      concise requests

  Cross-platform differences          Start with Windows and isolate OS
                                      integrations

  Sensitive screen content            Explicit consent, minimization, no
                                      default screenshot retention

  Unsafe automation                   Manual guided mode first,
                                      confirmation gates

  Large session context               Summaries and bounded context
                                      windows

  Database access misconfiguration    RLS and policy tests

  Storage data exposure               Private buckets, ownership
                                      policies, signed URLs

  Free-plan project pauses            Monitor inactivity and choose
                                      suitable production plan
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 25. Success Metrics

Measure whether the application actually helps users learn.

-   Lesson completion rate.
-   Percentage of steps completed without assistance.
-   Verification accuracy.
-   Recovery success rate.
-   Average time to complete a lesson.
-   Number of repeated mistakes.
-   Practice-task success rate.
-   Session continuation rate.
-   User-reported clarity and usefulness.
-   Average API cost per completed lesson.

Do not optimize only for number of tasks completed. The central goal is
learning and user independence.

------------------------------------------------------------------------

# 26. Future Enhancements

-   macOS and Linux support.
-   Application-specific teaching packs.
-   Import user-created lesson documents.
-   Supported tutorial-video-to-lesson conversion.
-   Multilingual teaching.
-   Offline/local model support for selected tasks.
-   Advanced accessibility integrations.
-   Team and classroom learning.
-   Teacher-created lesson templates.
-   Exportable learning reports.
-   Custom voice and visual themes.
-   Optional approved task automation.
-   Learning recommendations based on skill gaps.
-   pgvector-powered semantic learning memory.
-   Realtime collaborative teaching sessions.

------------------------------------------------------------------------

# 27. Final Project Definition

## Proposed title

**Adaptive AI-Powered Desktop Tutor Using Multimodal Large Language
Models**

## Abstract

The proposed system is an AI-powered desktop teaching application
designed to help users learn and operate software through contextual,
interactive guidance. Developed using Electron, React, and TypeScript,
the application integrates multimodal AI capabilities through the OpenAI
API and uses Supabase for authentication, relational data persistence,
file storage, and selected server-side operations.

The system captures user-approved screen context, processes voice or
text questions, and generates structured step-by-step instructions. A
transparent desktop overlay displays a secondary AI cursor and
contextual highlights to guide users through actions. The application
verifies whether each step has been completed using available
accessibility information and visual analysis. It can explain errors,
provide corrective guidance, and adapt future lessons using stored
learning history.

The learning-first approach differs from conventional desktop assistants
by emphasizing user understanding, action verification, practice, and
long-term learning progress rather than task execution alone. The system
aims to provide an accessible and personalized method for learning
desktop software.

## Core innovation

1.  Multimodal screen and voice understanding.
2.  Context-aware instructional planning.
3.  Visual desktop guidance.
4.  Evidence-based action verification.
5.  Adaptive learning and persistent progress.

## Final product statement

> The Adaptive AI-Powered Desktop Tutor is a learning-first AI desktop
> application that acts like a personal computer teacher. It understands
> the user's screen, listens to questions, guides actions visually,
> verifies each step, explains mistakes, and remembers the learner's
> progress.

------------------------------------------------------------------------

# 28. Implementation Principles

1.  **Teach before automating:** The user should understand the action
    before the system offers to perform it.
2.  **Verify before progressing:** Never assume an instruction was
    completed.
3.  **Ask instead of guessing:** Ambiguous UI targets require
    confirmation.
4.  **Privacy by design:** Capture and send only information needed for
    the current lesson.
5.  **Secure by default:** Protect API keys, Supabase data, and desktop
    permissions.
6.  **Build for one platform first:** Make Windows reliable before
    expanding.
7.  **Measure learning:** Evaluate whether users become more
    independent, not merely faster.
8.  **Keep the user in control:** Provide visible pause, stop, and
    emergency-hide controls.

**Recommended first milestone:** Build a Windows Electron application
where a user can ask a voice question, approve a screenshot, receive
structured instructions from OpenAI, and see a non-interactive AI cursor
guide them through one verified task. Persist the session and steps in
Supabase. Add adaptive learning memory after this core loop works
reliably.

------------------------------------------------------------------------

# 29. Official Documentation

-   Electron: https://www.electronjs.org/docs/latest/
-   React: https://react.dev/
-   TypeScript: https://www.typescriptlang.org/docs/
-   Vite: https://vite.dev/guide/
-   OpenAI API: https://platform.openai.com/docs/
-   Supabase documentation: https://supabase.com/docs
-   Supabase PostgreSQL: https://supabase.com/docs/guides/database
-   Supabase Auth: https://supabase.com/docs/guides/auth
-   Supabase Storage: https://supabase.com/docs/guides/storage
-   Supabase Edge Functions: https://supabase.com/docs/guides/functions
-   Supabase Row Level Security:
    https://supabase.com/docs/guides/database/postgres/row-level-security
-   Supabase Vector: https://supabase.com/docs/guides/ai/vector-columns
-   Supabase pricing: https://supabase.com/pricing
