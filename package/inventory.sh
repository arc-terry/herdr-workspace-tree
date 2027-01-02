# Customer-owned runtime dependencies; shipped Herdr mods stay in the host.
customer_mods='customer-agents customer-machines customer-spaces customer-tabs customer-git-graph customer-pier-todos'

layout_files() {
  printf '%s\n' layouts/spaces-tree.json
  for mod do
    printf 'mods/%s\n' "$mod/main.js" "$mod/mod.json"
    if [ "$mod" = customer-git-graph ]; then
      printf 'mods/customer-git-graph/%s\n' graph.svg lanes.js LICENSE LICENSE-lucide.txt
    fi
  done
}
