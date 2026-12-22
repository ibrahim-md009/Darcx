/* project categories (the filter on the Projects page). Content published before categories existed
   only has the two old filter texts, so the two original categories are built from them. */
export function projectTypes(saved) {
  if (saved?.projectTypes?.length) return saved.projectTypes;
  return [["web", "f_web", "مواقع إلكترونية", "Websites"], ["system", "f_sys", "أنظمة إدارة", "Business systems"]]
    .map(([id, key, ar, en]) => ({ id, name: { ar: saved?.i18n?.ar?.[key] || ar, en: saved?.i18n?.en?.[key] || en } }));
}
