import Papa from "papaparse";
export const groups = {
  Valves: ["Ball valves", "Gate valves", "Check valves"],
  Fittings: ["Elbows", "Couplings", "Tees"],
  Pipes: ["Copper pipes", "PVC pipes", "Steel pipes"],
  Pumps: ["Circulator pumps", "Sump pumps"],
};
export const fields = [
  "sku",
  "name",
  "category",
  "type",
  "supplier",
  "material",
  "size",
];
export const score = (p) =>
  Math.round((fields.filter((k) => p[k]?.trim()).length * 100) / fields.length);
export const clean = (v) => String(v ?? "").trim();
export function record(input) {
  const p = Object.fromEntries(fields.map((k) => [k, clean(input[k])]));
  p.sku = p.sku.toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9._-]{1,39}$/.test(p.sku) || !p.name)
    throw Error(
      "Enter a name and a 2–40 character SKU using letters, numbers, dots, underscores or hyphens.",
    );
  if (Object.values(p).some((v) => v.length > 120 || /^[=+@-]/.test(v)))
    throw Error(
      "Use up to 120 characters per field and avoid formula prefixes.",
    );
  if (
    !Object.hasOwn(groups, p.category) ||
    !groups[p.category].includes(p.type)
  )
    throw Error("Choose a valid category and product type.");
  return p;
}
export function csv(text) {
  const { data, errors, meta } = Papa.parse(text, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim().toLowerCase(),
  });
  if (
    errors.length ||
    !fields.every((k) => meta.fields?.includes(k)) ||
    !data.length
  )
    throw Error("Check the CSV format. Required headers: " + fields.join(", "));
  return data;
}
export function change(
  state,
  { action, rows = [], sku, supplier },
  at = new Date().toISOString(),
) {
  let { products, suppliers, history, version } = state;
  let event;
  if (action === "Add supplier") {
    const name = clean(supplier);
    if (
      !name ||
      name.length > 100 ||
      /^[=+@-]/.test(name) ||
      suppliers.some((s) => s.toLowerCase() === name.toLowerCase())
    )
      throw Error("Enter a unique supplier name.");
    suppliers = [...suppliers, name];
    event = name;
  } else if (["Create", "Import", "Edit"].includes(action)) {
    if (
      !Array.isArray(rows) ||
      !rows.length ||
      rows.length > 500 ||
      (action !== "Import" && rows.length !== 1)
    )
      throw Error("Import 1–500 products at a time.");
    const seen = new Set(products.map((p) => p.sku));
    const old = products.find((p) => p.sku === sku);
    if (action === "Edit" && (!old || old.status === "In review"))
      throw Error("Return the product to draft first.");
    const next = rows.map((row, i) => {
      const p = record(row);
      if (action === "Edit" ? p.sku !== sku : seen.has(p.sku))
        throw Error("Duplicate or changed SKU: " + p.sku);
      if (p.supplier && !suppliers.includes(p.supplier))
        throw Error("Add supplier first: " + p.supplier);
      seen.add(p.sku);
      return { ...p, status: "Draft", updated: at };
    });
    products =
      action === "Edit"
        ? products.map((p) => (p === old ? next[0] : p))
        : [...next, ...products];
    event = next.map((p) => p.sku).join(", ");
  } else {
    const p = products.find((p) => p.sku === sku);
    const status = {
      Draft: { Submit: "In review" },
      "In review": { Approve: "Approved", Return: "Draft" },
    }[p?.status]?.[action];
    if (typeof status !== "string" || (action !== "Return" && score(p) !== 100))
      throw Error(
        "Complete all attributes before review and follow the approval sequence.",
      );
    products = products.map((x) =>
      x === p ? { ...x, status, updated: at } : x,
    );
    event = sku;
  }
  return {
    version: version + 1,
    products,
    suppliers,
    history: [{ action, event, at }, ...history],
  };
}
export function seed() {
  const suppliers = [
    "Northline Supply",
    "Atlas Industrial",
    "Cedar Works",
    "Delta Flow",
  ];
  const products = [
    "Brass ball valve",
    "Copper 90° elbow",
    "Type L copper pipe",
    "Bronze circulator pump",
    "Flanged gate valve",
    "Threaded coupling",
    "Schedule 40 PVC pipe",
    "Submersible sump pump",
    "Swing check valve",
    "Reducing tee",
    "Galvanized steel pipe",
    "Inline circulator pump",
    "Full port ball valve",
    "Street elbow",
    "Seamless copper pipe",
    "Cast iron sump pump",
  ].map((name, i) => {
    const category = Object.keys(groups)[i % 4],
      type = groups[category][[0, 1, 2, 0][i >> 2] % groups[category].length];
    return {
      sku: ["VLV", "FIT", "PIP", "PMP"][i % 4] + "-" + (1048 - i),
      name,
      category,
      type,
      supplier: suppliers[(i + (i >> 2)) % 4],
      material: [
        "Brass",
        "Copper",
        "Copper",
        "Bronze",
        "Iron",
        "",
        "PVC",
        "Steel",
        "Bronze",
        "Copper",
        "Steel",
        "",
        "Brass",
        "Brass",
        "Copper",
        "Iron",
      ][i],
      size: [2, 5, 13].includes(i)
        ? ""
        : ["1 in", "½ in", "¾ in", "2 in"][i % 4],
      status: [2, 5, 11, 13].includes(i)
        ? "Draft"
        : i % 4 === 1 || i === 4
          ? "In review"
          : "Approved",
      updated: "2026-11-" + (28 - i) + "T12:00:00Z",
    };
  });
  return {
    version: 0,
    products,
    suppliers,
    history: [
      {
        action: "Initialize",
        event: "16 sample products",
        at: "2026-11-28T12:00:00Z",
      },
    ],
  };
}
