-- 방명록 테이블. Neon의 SQL Editor에서 한 번만 실행해요.
create table if not exists guestbook (
  id         bigint generated always as identity primary key,
  message    text not null check (char_length(message) between 1 and 200),
  created_at timestamptz not null default now()
);
