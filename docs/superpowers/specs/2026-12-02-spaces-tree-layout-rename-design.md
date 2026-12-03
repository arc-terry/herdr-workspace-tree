# Spaces Tree Layout Rename Design

## Intent
Rename the gallery-facing layout title to **Spaces Tree** and replace the Herdr Settings → Look → Layout entry `customer` with **Spaces Tree**.

## Goals
- Change the first `RECIPE.md` heading to `# Spaces Tree`, which the gallery uses as its title.
- Rename `layouts/customer.json` to `layouts/Spaces Tree.json`, because Herdr derives a layout's Settings name from its filename.
- Keep the package install/uninstall round trip safe when the installed layout path contains a space.
- Update references that instruct people to select or locate the layout.

## Non-goals
- Do not rename the four `customer-*` mod IDs, their persisted state, or their UI behavior.
- Do not preserve `customer` as a compatibility layout.
- Do not change the package archive or installer ownership-record names.

## Approach
Use the exact display name as the layout filename stem. Change package ownership records from space-separated fields to tab-separated fields so `layouts/Spaces Tree.json` can be installed, validated, and removed without splitting its path. Update the package regression test to exercise that path.

## Compatibility
This is an intentional breaking layout-ID rename. Existing users must select **Spaces Tree** after upgrading; their existing `layouts/customer.json` is not migrated or removed by the new package.
