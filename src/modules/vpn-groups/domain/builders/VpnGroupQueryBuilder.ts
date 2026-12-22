export function buildListVpnGroupsQuery() {
  return { orderBy: { name: "asc" as const } };
}

export function buildFindVpnGroupByIdQuery(id: number) {
  return { where: { id } };
}

export function buildFindVpnGroupByNameQuery(name: string) {
  return { where: { name: name.trim().toLowerCase() } };
}
