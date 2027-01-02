alter table users add column if not exists role text not null default 'user';

insert into users (kakao_id, nickname, username, password_hash, role)
values (
  'system-manager',
  'Snowlog',
  'twinkle!',
  'scrypt$ecbf8f0af0b0dc071799b0bfaf44e40e$f6f6a74e969149f29eef0d2f3e73aec89ef53ad0d05b48cfc39cb27e21b8cc90c6600f6c4686022e5747c988cbbe222a6849a298dded33b20f89e6ffbad8a801',
  'manager'
)
on conflict (kakao_id) do update
  set nickname = excluded.nickname,
      username = excluded.username,
      password_hash = excluded.password_hash,
      role = 'manager';
