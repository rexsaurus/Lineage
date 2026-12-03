# This project USES Lineage; it doesn't contain it. The release it runs is pinned in lineage.lock
# and installed read-only under ~/.lineage/releases/<tag> (make update-lineage TO=<tag> APPLY=1).
#
#   make dashboard              the dashboard of the pinned release, on this project
#   make lineage-version        which Lineage this project runs
#   make update-lineage         show what the newest release would change (changelog, and
#                               which of your files it would touch). Changes nothing.
#   make update-lineage APPLY=1 install it and pin it. Your material is never touched; stories
#                               a release would alter are marked stale and listed, not rewritten.
#   TO=v0.4.0                   pick a release instead of the newest
#
# Until the pinned release is installed, these run the Lineage checkout this project was made
# from (LINEAGE_CHECKOUT, set by `make new`; override it on the command line if you move it).
LOCK_TAG         := $(shell python3 -c "import json;print(json.load(open('lineage.lock'))['tag'])" 2>/dev/null)
LINEAGE_HOME     ?= $(HOME)/.lineage
LINEAGE_CHECKOUT ?= @LINEAGE_CHECKOUT@
RELEASE_BIN      := $(LINEAGE_HOME)/releases/$(LOCK_TAG)/bin/lineage
LINEAGE_BIN      := $(if $(wildcard $(RELEASE_BIN)),$(RELEASE_BIN),$(if $(LINEAGE_CHECKOUT),$(LINEAGE_CHECKOUT)/bin/lineage))
UPDATE_ARGS      := $(if $(TO),--to $(TO)) $(if $(APPLY),--apply)
export LINEAGE_HOME

.PHONY: dashboard lineage-version update-lineage need-lineage
need-lineage:
	@test -n "$(LINEAGE_BIN)" && test -x "$(LINEAGE_BIN)" || { echo "Lineage $(LOCK_TAG) is not installed and no Lineage checkout is known. Run: make update-lineage TO=$(LOCK_TAG) APPLY=1 LINEAGE_CHECKOUT=path/to/Lineage"; exit 1; }
dashboard: need-lineage
	@$(LINEAGE_BIN) dashboard --project .
lineage-version: need-lineage
	@$(LINEAGE_BIN) version --project .
update-lineage: need-lineage
	@$(LINEAGE_BIN) update --project . $(UPDATE_ARGS)
