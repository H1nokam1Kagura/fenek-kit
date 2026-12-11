# Where the full system lives

The full Fenek implementation is private. An authorized evaluation snapshot is available on request through the
private mirror. That snapshot is a curated export without history: it does not contain every internal
component, and it is not necessarily the latest deployed build.

## Which version this is

This repository is Fenek Kit **v0.1.0**. Which revision of the private system each public version describes is
meant to be kept in the private system's own release records, not here.

## What is here and what is not

This repository is a clean-room illustration: the roles, contracts, stage order, gates and principles of the
full system as its authors describe them, written from scratch as a small static page. No implementation code from the full system is included or run here.
Separately labelled recorded replays include curated saved outputs from author-run workflows, including
the Kenya short-rains map and its sanitised record. These are selected artifacts, not the engine,
a complete transcript or independently verified evidence of the private system.

## Asking for access

Open an issue on this repository saying who you are and what you would like to use the full system for. The
owner will reply and, where it fits, pass the request on to the people who grant access.

## Keeping this in step (drift check)

The pages here can drift from the private system as it changes. The intended maintenance process (described
here, not evidenced by a record in this repository):

1. Each public version (here v0.1.0) is to be recorded, in the private release records, against the private
   revision it describes.
2. When the private system moves, its maintainers diff it from that recorded revision and list changes that touch
   a part described here: the stage order, the gates, the release rule, System 1's action policy, the cascade guard,
   the task contract.
3. Each listed change either updates the matching page here (and a new public version is recorded) or is noted as
   not affecting the illustration.
4. Before anything here is published, a release scan checks the whole tree for internal names, identifiers and
   personal details, and an independent review reads the result.

A future step could automate (2) as a scheduled job in the private system that flags a watched part changing after
the recorded revision.
