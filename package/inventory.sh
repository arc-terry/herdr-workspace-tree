# Customer-owned runtime dependencies; shipped Herdr mods stay in the host.
customer_mods='customer-agents customer-tabs customer-files-window customer-files'

layout_files() {
  printf '%s\n' 'layouts/Spaces Tree.json'
  for mod do
    printf 'mods/%s\n' "$mod/main.js" "$mod/mod.json"
  done
}
