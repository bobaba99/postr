---
summary: "npm run db:start" stops with an error under the Supabase tool installed on the owner's Mac, because the settings file uses a section name that version refuses.
status: open
---

# The local database stops at its start with the installed Supabase tool

## What happens

A person runs `npm run db:start` (or `db:reset`, `db:test`) on a Mac with the Supabase tool 3.7.0. It stops before it
starts anything. They expect the local database with all migrations.

**To see it:** in a scratch copy of `supabase/config.toml`, run `supabase status`. TESTED 2026-12-24:

```
inbucket in supabase/config.toml is no longer supported. Use local_smtp instead.
```

## Attempts

### Attempt 1

- **Hypothesis:** the section `[inbucket]` alone stops the tool; its new name is `[local_smtp]`.
- **Method:** the same command on the same copy, with that one word changed.
- **Result:** the settings are read, and the tool goes on to look for the database. With the new name, `supabase start`
  brought up Postgres 17.12 with all 32 migrations.
- **Fixed:** still open.

## Cause

`supabase/config.toml` line 99 has the name from an older version of the tool.

**Same cause elsewhere:** the tests on GitHub use version 2.101.0 (`.github/workflows/ci.yml`), which knows the old name.

## Fix

Waits for a yes from the owner. Renaming the section changes what version 2.101.0 on GitHub reads, so both go together:
first see whether 2.101.0 accepts `[local_smtp]`; the comment in `ci.yml` says what else a newer version there brings.

## Still open

The rename, and which version GitHub should use.

## Lesson

A tool that is pinned in one place and free in another grows apart: name the version where people run it by hand too.
