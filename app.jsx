import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers3,
  Boxes,
  ClipboardCheck,
  ShieldCheck,
  Factory,
  History,
  Plus,
  Upload,
  Download,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  CircleCheck,
  Clock3,
  FilePenLine,
  Package,
  Database,
  ArrowRight,
  Menu,
} from "lucide-react";
import Papa from "papaparse";
import { seed, score, groups, fields, change, csv } from "./model.js";
import "./app.css";
const pages = [
  "Products",
  "Review queue",
  "Data quality",
  "Suppliers",
  "Activity log",
];
const icons = [Boxes, ClipboardCheck, ShieldCheck, Factory, History];
// Keep the existing storage key so an upgrade on the same origin preserves drafts.
const key = "foundry-mdm-v1";
async function request(body) {
  const r = await fetch(
    "/api/catalog",
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const result = await r.json();
  if (!r.ok) throw Error(result.error);
  return result;
}
function Part({ category }) {
  const i = Object.keys(groups).indexOf(category);
  const color = ["#b17a31", "#ba653f", "#5285a1", "#486796"][i];
  return (
    <svg
      viewBox="0 0 48 48"
      className="part"
      style={{ background: color + "13" }}
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <g transform="rotate(-24 24 24)" fill={color + "2a"}>
        {i === 0 ? (
          <>
            <path d="M5 21h10l4-4h10l4 4h10v13H33l-4 4H19l-4-4H5zM10 21v13m28-13v13M21 17V9h6v8" />
            <path stroke="#c64f3c" strokeWidth="4" d="M16 9h24" />
          </>
        ) : i === 1 ? (
          <>
            <path d="M6 24h11q6 0 6-6V7h14v11q0 20-20 20H6zM10 24v14m13-26h14" />
            <ellipse cx="30" cy="7" rx="7" ry="3" />
          </>
        ) : i === 2 ? (
          <>
            {[0, 13].map((n) => (
              <g key={n} transform={"translate(0 " + n + ")"}>
                <path d="M9 10h29a4 6 0 0 1 0 12H9Z" />
                <ellipse cx="9" cy="16" rx="4" ry="6" />
              </g>
            ))}
          </>
        ) : (
          <>
            <path d="M10 18V7h9v9l17 2v18H14ZM36 22h8v10h-8M7 39h31" />
            <circle cx="17" cy="27" r="11" />
            <circle cx="17" cy="27" r="5" />
          </>
        )}
      </g>
    </svg>
  );
}
function App() {
  const [data, set] = useState(null),
    [page, go] = useState(0),
    [query, Q] = useState(""),
    [cat, C] = useState(""),
    [status, S] = useState(""),
    [index, I] = useState(0),
    [modal, M] = useState(""),
    [product, P] = useState({}),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    [menu, U] = useState(false),
    [sort, T] = useState(0);
  useEffect(() => {
    (async () => {
      try {
        set(
          REMOTE
            ? await request()
            : JSON.parse(localStorage.getItem(key)) || seed(),
        );
      } catch (e) {
        E(e.message);
      }
    })();
  }, []);
  useEffect(() => {
    const f = (e) => {
      if (e.key === "Escape") {
        M("");
        U(false);
        E("");
      }
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);
  if (!data) return <main>{error || "Loading catalog…"}</main>;
  const { products, suppliers, history } = data;
  const review = products.filter((p) => p.status === "In review"),
    issues = products.filter((p) => score(p) < 100);
  function open(name = "", p = {}) {
    P(p);
    M(name);
    E("");
  }
  function navigate(n, s = "", q = "") {
    go(n);
    Q(q);
    C("");
    S(s);
    I(0);
    U(false);
    open();
  }
  async function save(action, params = {}) {
    B(true);
    try {
      const command = { action, version: data.version, ...params };
      const next = REMOTE ? await request(command) : change(data, command);
      if (!REMOTE) localStorage.setItem(key, JSON.stringify(next));
      set(next);
      open();
      I(0);
      if (["Import", "Create"].includes(action)) navigate(0);
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  const list = (page === 1 ? review : page === 2 ? issues : products).filter(
    (p) =>
      (!cat || p.category === cat) &&
      (!status || p.status === status) &&
      fields.some((k) => p[k].toLowerCase().includes(query.toLowerCase())),
  );
  if (sort) list.sort((a, b) => sort * a.name.localeCompare(b.name));
  const count = 8,
    start =
      Math.min(index, Math.max(0, Math.ceil(list.length / count) - 1)) * count;
  function download() {
    const url = URL.createObjectURL(
      new Blob(
        [
          Papa.unparse(
            { fields, data: list.map((p) => fields.map((k) => p[k])) },
            { escapeFormulae: true },
          ),
        ],
        { type: "text/csv" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "products.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const select = (items, value, fn, title) => (
    <select
      aria-label={title}
      value={value || ""}
      onChange={(e) => {
        fn(e.target.value);
        I(0);
      }}
    >
      <option value="">{title}</option>
      {items.map((v) => (
        <option key={v}>{v}</option>
      ))}
    </select>
  );
  const act = (action, label, primary = true) => (
    <button
      disabled={busy}
      className={primary ? "primary" : ""}
      onClick={() => save(action, { sku: product.sku })}
    >
      {label}
    </button>
  );
  return (
    <>
      <aside className={menu ? "show" : ""}>
        <strong>
          <Layers3 /> ValveFolio
        </strong>
        <small>WORKSPACE</small>
        {pages.map((v, i) => {
          const Icon = icons[i];
          return (
            <button
              key={v}
              className={page === i ? "active" : ""}
              onClick={() => navigate(i)}
            >
              <Icon />
              {v}
              {i === 1 && <b>{review.length}</b>}
            </button>
          );
        })}
        <div className="storage">
          <Database />
          {REMOTE ? "PostgreSQL" : "Browser demo"}
          <br />
          {REMOTE ? "Connected catalog" : "Saved in this browser"}
        </div>
      </aside>
      <main>
        <header>
          <button className="mobile" onClick={() => U(!menu)}>
            <Menu /> ValveFolio
          </button>
          Product master <ChevronRight /> <em>{pages[page]}</em>
          <span className="avatar">KS</span>
        </header>
        <section>
          <div className="row">
            <h1>{["Product catalog", ...pages.slice(1)][page]}</h1>
            {page === 0 && (
              <>
                <button onClick={() => open("Import CSV")}>
                  <Upload />
                  Import
                </button>
                <button className="primary" onClick={() => open("New product")}>
                  <Plus />
                  Add product
                </button>
              </>
            )}
            {page === 3 && (
              <button className="primary" onClick={() => open("Add supplier")}>
                <Plus />
                Add supplier
              </button>
            )}
          </div>
          {page === 0 && (
            <div className="stats">
              {["Total products", "Approved", "In review", "Draft"].map(
                (v, i) => {
                  const Icon = [Package, CircleCheck, Clock3, FilePenLine][i];
                  return (
                    <button key={v} onClick={() => navigate(0, i ? v : "")}>
                      <i>
                        <Icon />
                      </i>
                      <div>
                        {v}
                        <h2>
                          {i
                            ? products.filter((p) => p.status === v).length
                            : products.length}
                        </h2>
                      </div>
                    </button>
                  );
                },
              )}
            </div>
          )}
          {page === 2 && (
            <p>
              {issues.length} products have missing attributes. Complete all
              seven fields before submission.
            </p>
          )}
          <article>
            {page < 3 ? (
              <>
                <div className="row filters">
                  <label className="search">
                    <Search />
                    <input
                      placeholder="Search products or SKUs"
                      value={query}
                      onChange={(e) => {
                        Q(e.target.value);
                        I(0);
                      }}
                    />
                  </label>
                  {select(Object.keys(groups), cat, C, "All categories")}
                  {page === 0 &&
                    select(
                      ["Approved", "In review", "Draft"],
                      status,
                      S,
                      "All statuses",
                    )}
                  <button onClick={download}>
                    <Download />
                    Export
                  </button>
                </div>
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>
                          <button onClick={() => T(sort === 1 ? -1 : 1)}>
                            Product <ChevronsUpDown />
                          </button>
                        </th>
                        <th>Category</th>
                        <th>Supplier</th>
                        <th>Completeness</th>
                        <th>Status</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {list.slice(start, start + count).map((p) => (
                        <tr
                          key={p.sku}
                          onClick={() => open("Product details", p)}
                        >
                          <td>
                            <button className="name">
                              <Part category={p.category} />
                              <div>
                                {p.name}
                                <small>{p.sku}</small>
                              </div>
                            </button>
                          </td>
                          <td>{p.category}</td>
                          <td>{p.supplier || "Unassigned"}</td>
                          <td>
                            <div className="meter">
                              <div>
                                <b
                                  style={{
                                    width: score(p) + "%",
                                    background:
                                      score(p) < 100 ? "#e19a32" : "#16a47e",
                                  }}
                                />
                              </div>
                              {score(p)}%
                            </div>
                          </td>
                          <td>
                            <span className={"pill " + p.status.split(" ")[0]}>
                              {p.status}
                            </span>
                          </td>
                          <td>
                            <ChevronRight />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <footer>
                  {list.length
                    ? start +
                      1 +
                      "–" +
                      Math.min(list.length, start + count) +
                      " of " +
                      list.length +
                      " products"
                    : "No matching products"}
                  <button
                    aria-label="Previous"
                    disabled={!start}
                    onClick={() => I(start / count - 1)}
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    aria-label="Next"
                    disabled={start + count >= list.length}
                    onClick={() => I(start / count + 1)}
                  >
                    <ChevronRight />
                  </button>
                </footer>
              </>
            ) : page === 3 ? (
              suppliers.map((s) => (
                <button
                  className="entry"
                  key={s}
                  onClick={() => navigate(0, "", s)}
                >
                  <Factory />
                  {s}
                  <span>
                    {products.filter((p) => p.supplier === s).length} products
                  </span>
                  <ArrowRight />
                </button>
              ))
            ) : (
              history.map((h, i) => (
                <div key={i} className="entry">
                  <b>{h.action}</b>
                  {h.event}
                  <span>{new Date(h.at).toLocaleString()}</span>
                </div>
              ))
            )}
          </article>
        </section>
      </main>
      {modal && (
        <div
          className="shade"
          onMouseDown={(e) => e.target === e.currentTarget && open()}
        >
          <div className="panel" role="dialog" aria-label={modal}>
            <div className="row">
              <h2>{modal}</h2>
              <button aria-label="Close" onClick={() => open()}>
                <X />
              </button>
            </div>
            {modal === "Product details" ? (
              <>
                <h3>
                  <Part category={product.category} />
                  {product.name}
                </h3>
                {[...fields.slice(0, 1), ...fields.slice(2), "status"].map(
                  (k) => (
                    <p className="detail" key={k}>
                      {k}
                      <b>{product[k] || "Missing"}</b>
                    </p>
                  ),
                )}
                <p>Completeness · {score(product)}%</p>
                <div className="row">
                  {product.status === "In review" ? (
                    <>
                      {act("Return", "Return to draft", false)}
                      {act("Approve", "Approve")}
                    </>
                  ) : (
                    <>
                      <button onClick={() => open("Edit product", product)}>
                        Edit product
                      </button>
                      {product.status === "Draft" &&
                        act("Submit", "Submit for review")}
                    </>
                  )}
                </div>
              </>
            ) : modal === "Import CSV" ? (
              <>
                <p>
                  Import up to 500 products as drafts. Each SKU must be unique.
                  Export the catalog for a template.
                </p>
                <code>{fields.join(", ")}</code>
                <input
                  type="file"
                  accept=".csv"
                  onChange={async (e) => {
                    try {
                      E("");
                      P({});
                      const f = e.target.files[0];
                      if (f.size > 500000)
                        throw Error("Maximum file size is 500 KB.");
                      P({ rows: csv(await f.text()) });
                    } catch (x) {
                      E(x.message);
                    }
                  }}
                />
                <button
                  className="primary"
                  disabled={!product.rows || busy}
                  onClick={() => save("Import", product)}
                >
                  Import {product.rows?.length} products
                </button>
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  save(
                    modal === "Add supplier"
                      ? modal
                      : modal === "New product"
                        ? "Create"
                        : "Edit",
                    {
                      rows: [product],
                      sku: product.sku,
                      supplier: product.name,
                    },
                  );
                }}
              >
                {(modal === "Add supplier" ? ["name"] : fields).map((k) => {
                  const update = (v) =>
                    P({
                      ...product,
                      [k]: v,
                      ...(k === "category" ? { type: "" } : {}),
                    });
                  return (
                    <label key={k}>
                      {k === "sku" ? "SKU" : k}
                      {["category", "type", "supplier"].includes(k) ? (
                        select(
                          k === "supplier"
                            ? suppliers
                            : k === "type"
                              ? groups[product.category] || []
                              : Object.keys(groups),
                          product[k],
                          update,
                          "Choose " + k,
                        )
                      ) : (
                        <input
                          disabled={k === "sku" && modal === "Edit product"}
                          required={["sku", "name"].includes(k)}
                          value={product[k] || ""}
                          onChange={(e) => update(e.target.value)}
                        />
                      )}
                    </label>
                  );
                })}
                <button className="primary" disabled={busy}>
                  {modal === "Add supplier" ? modal : "Save draft"}
                </button>
              </form>
            )}
            {error && <p role="alert">{error}</p>}
          </div>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
