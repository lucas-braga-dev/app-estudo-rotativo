# Repository Guidelines

## Project Structure

The current checkout contains Portuguese-language planning templates in `docs/templates/`. Choose the template that fits the decision you are recording.

- `BRD.md` covers the business problem, scope, and requirements.
- `PRD.md` covers system behavior, implementation, and release planning.
- `VARD.md` covers visual identity, interface structure, navigation, and accessibility.
- `WPRD.md` covers the MVP, development plan, and workflow.

Keep changes to reusable template wording in `docs/templates/`. When drafting a project-specific decision record, start from a copy of the relevant template.

## Build, Test, and Development

This checkout has no application source, build scripts, test suite, or configured linter. For documentation changes, run `rg --files docs` to confirm the affected files and `rg -n '^#' docs/templates` to review the heading structure. Preview edited Markdown and check that headings, lists, tables, and relative links render correctly. For completed decision records, check that placeholders have been filled and the review and approval section reflects the actual status.

## Style and Naming

Write template content in Portuguese and follow the surrounding terminology. Use one top-level heading per document, numbered second-level headings for template sections, and uppercase acronyms for template filenames, as in `VARD.md`. Preserve the existing section order when updating a template unless the change calls for restructuring it.

## Commits and Pull Requests

Git history is unavailable in this checkout. Use a short, action-oriented commit subject, for example `Clarify acceptance criteria in the VARD template`. In a pull request, identify the affected documents, explain why the change is needed, and summarize the checks performed. Link the relevant issue or decision when available. Include screenshots when the change affects rendered layout or documents a visual decision.
