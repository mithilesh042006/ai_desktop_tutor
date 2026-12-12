-- Voice input: allow 'transcribe' usage rows and track audio length.
alter table public.ai_usage drop constraint ai_usage_request_type_check;
alter table public.ai_usage add constraint ai_usage_request_type_check
  check (request_type in ('plan', 'verify', 'locate', 'transcribe'));

alter table public.ai_usage add column audio_seconds integer
  check (audio_seconds is null or audio_seconds >= 0);
