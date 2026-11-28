(function () {
  function shortProfile(name) {
    var map = {
      "Mega-bank (Bucket 4 GSIB)": "Bucket 4",
      "Global Universal (Bucket 3)": "Bucket 3",
      "Balanced GSIB (Bucket 2)": "Bucket 2",
      "Trading-Weighted GSIB (Bucket 1)": "Bucket 1",
      "Non-GSIB Pure-Play B-D": "Non-GSIB",
      "Regional / Boutique B-D": "Regional"
    };
    return map[name] || name;
  }

  function layoutBase(title, yTitle) {
    return {
      title: { text: title, font: { size: 20 } },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "#ffffff",
      margin: { t: 58, r: 24, b: 72, l: 68 },
      legend: { orientation: "h", y: 1.12, x: 0 },
      xaxis: {
        tickangle: -20,
        automargin: true,
        gridcolor: "rgba(25,51,65,0.10)",
        zeroline: false
      },
      yaxis: {
        title: yTitle,
        gridcolor: "rgba(25,51,65,0.14)",
        zerolinecolor: "rgba(25,51,65,0.35)",
        ticksuffix: ""
      },
      font: {
        family: "Space Grotesk, Segoe UI, sans-serif",
        color: "#172733"
      }
    };
  }

  function renderPlot(targetId, traces, layout) {
    var el = document.getElementById(targetId);
    if (!el || !window.Plotly) return;
    var figure = el.closest("figure");
    var config = {
      responsive: true,
      displaylogo: false,
      modeBarButtonsToRemove: ["select2d", "lasso2d"]
    };
    Plotly.newPlot(el, traces, layout, config)
      .then(function () {
        if (figure) {
          figure.classList.add("plotly-ready");
          figure.classList.remove("plotly-error");
        }
      })
      .catch(function (err) {
        console.error(err);
        if (figure) {
          figure.classList.add("plotly-error");
        }
      });
  }

  function showFallbackMessage(targetId, message) {
    var el = document.getElementById(targetId);
    if (!el) return;
    el.innerHTML = '<p class="plot-error">' + message + "</p>";
  }

  function buildKeyResults() {
    fetch("public/data/key_results.json")
      .then(function (r) {
        if (!r.ok) throw new Error("Unable to load key results data");
        return r.json();
      })
      .then(function (data) {
        var profiles = data.profiles;
        var labels = profiles.map(shortProfile);
        var d05 = data.delta05.profiles;
        var d20 = data.delta20.profiles;

        var expBefore = profiles.map(function (p) { return d05[p].exposure_before; });
        var expAfter05 = profiles.map(function (p) { return d05[p].exposure_after; });
        var expAfter20 = profiles.map(function (p) { return d20[p].exposure_after; });

        var pnlBefore = profiles.map(function (p) { return d05[p].pnl_before; });
        var pnlAfter05 = profiles.map(function (p) { return d05[p].pnl_after; });
        var pnlAfter20 = profiles.map(function (p) { return d20[p].pnl_after; });

        var expPct05 = profiles.map(function (p) { return d05[p].exposure_change * 100; });
        var expPct20 = profiles.map(function (p) { return d20[p].exposure_change * 100; });
        var pnlPct05 = profiles.map(function (p) { return d05[p].pnl_change * 100; });
        var pnlPct20 = profiles.map(function (p) { return d20[p].pnl_change * 100; });

        var colorBefore = "#6b7280";
        var color05 = "#2563eb";
        var color20 = "#f97316";

        renderPlot(
          "kr-exposure-usd",
          [
            { type: "bar", name: "Initial", x: labels, y: expBefore, marker: { color: colorBefore } },
            { type: "bar", name: "delta=0.05", x: labels, y: expAfter05, marker: { color: color05 } },
            { type: "bar", name: "delta=0.20", x: labels, y: expAfter20, marker: { color: color20 } }
          ],
          Object.assign(layoutBase("Exposure by Profile (USD)", "USD"), { barmode: "group" })
        );

        renderPlot(
          "kr-pnl-usd",
          [
            { type: "bar", name: "Initial", x: labels, y: pnlBefore, marker: { color: colorBefore } },
            { type: "bar", name: "delta=0.05", x: labels, y: pnlAfter05, marker: { color: color05 } },
            { type: "bar", name: "delta=0.20", x: labels, y: pnlAfter20, marker: { color: color20 } }
          ],
          Object.assign(layoutBase("PnL by Profile (USD)", "USD"), { barmode: "group" })
        );

        renderPlot(
          "kr-exposure-pct",
          [
            { type: "bar", name: "delta=0.05", x: labels, y: expPct05, marker: { color: color05 } },
            { type: "bar", name: "delta=0.20", x: labels, y: expPct20, marker: { color: color20 } }
          ],
          Object.assign(layoutBase("Exposure Change vs Initial (%)", "%"), { barmode: "group" })
        );

        renderPlot(
          "kr-pnl-pct",
          [
            { type: "bar", name: "delta=0.05", x: labels, y: pnlPct05, marker: { color: color05 } },
            { type: "bar", name: "delta=0.20", x: labels, y: pnlPct20, marker: { color: color20 } }
          ],
          Object.assign(layoutBase("PnL Change vs Initial (%)", "%"), { barmode: "group" })
        );
      })
      .catch(function (err) {
        ["kr-exposure-usd", "kr-pnl-usd", "kr-exposure-pct", "kr-pnl-pct"].forEach(function (id) {
          showFallbackMessage(id, "Interactive data unavailable. Static figure is shown below.");
        });
        console.error(err);
      });
  }

  function buildBenchmarks() {
    fetch("public/data/benchmark_data.json")
      .then(function (r) {
        if (!r.ok) throw new Error("Unable to load benchmark data");
        return r.json();
      })
      .then(function (data) {
        var scaling = data.scaling;
        renderPlot(
          "bm-scaling",
          [
            {
              type: "scatter",
              mode: "lines+markers",
              name: "Hard solve",
              x: scaling.hard.n,
              y: scaling.hard.mean,
              marker: { color: "#2563eb" },
              line: { color: "#2563eb", width: 2 }
            },
            {
              type: "scatter",
              mode: "lines+markers",
              name: "Soft solve",
              x: scaling.soft.n,
              y: scaling.soft.mean,
              marker: { color: "#f97316" },
              line: { color: "#f97316", width: 2 }
            },
            {
              type: "scatter",
              mode: "lines+markers",
              name: "Cert build",
              x: scaling.cert.n,
              y: scaling.cert.mean,
              marker: { color: "#10b981" },
              line: { color: "#10b981", width: 2 }
            },
            {
              type: "scatter",
              mode: "lines+markers",
              name: "Cert verify",
              x: scaling.cert.n,
              y: scaling.cert.verify_mean,
              marker: { color: "#7c3aed" },
              line: { color: "#7c3aed", width: 2, dash: "dot" }
            }
          ],
          Object.assign(layoutBase("Scaling and Verification", "Seconds"), {
            xaxis: {
              type: "log",
              title: "Segments (log)",
              gridcolor: "rgba(25,51,65,0.10)"
            },
            yaxis: {
              type: "log",
              title: "Runtime (s, log)",
              gridcolor: "rgba(25,51,65,0.14)"
            }
          })
        );

        if (data.overhead) {
          renderPlot(
            "bm-overhead",
            [
              {
                type: "scatter",
                mode: "lines+markers",
                name: "Overhead (soft/hard)",
                x: data.overhead.n,
                y: data.overhead.overhead,
                marker: { color: "#f97316" },
                line: { color: "#f97316", width: 2 }
              }
            ],
            Object.assign(layoutBase("Soft Over Hard Runtime Ratio", "x ratio"), {
              xaxis: { type: "log", title: "Segments (log)", gridcolor: "rgba(25,51,65,0.10)" }
            })
          );
        }

        renderPlot(
          "bm-cases",
          [
            {
              type: "bar",
              name: "Runtime (s)",
              x: data.cases.case,
              y: data.cases.mean,
              marker: { color: "#2563eb" }
            }
          ],
          Object.assign(layoutBase("Case Runtime Comparison", "Seconds"), { barmode: "group" })
        );

        renderPlot(
          "bm-feasibility",
          [
            {
              type: "scatter",
              mode: "lines+markers",
              name: "Feasibility check",
              x: data.feasibility.n,
              y: data.feasibility.mean,
              marker: { color: "#ef4444" },
              line: { color: "#ef4444", width: 2 }
            }
          ],
          Object.assign(layoutBase("Feasibility Check Scaling", "Seconds"), {
            xaxis: { type: "log", title: "Segments (log)", gridcolor: "rgba(25,51,65,0.10)" }
          })
        );

        var throughputY = scaling.hard.n.map(function (n, idx) {
          return n / scaling.hard.mean[idx];
        });
        renderPlot(
          "bm-throughput",
          [
            {
              type: "scatter",
              mode: "lines+markers",
              name: "Throughput",
              x: scaling.hard.n,
              y: throughputY,
              marker: { color: "#0ea5e9" },
              line: { color: "#0ea5e9", width: 2 }
            }
          ],
          Object.assign(layoutBase("Throughput", "Segments per second"), {
            xaxis: { type: "log", title: "Segments (log)", gridcolor: "rgba(25,51,65,0.10)" }
          })
        );

        renderPlot(
          "bm-delta",
          [
            {
              type: "scatter",
              mode: "lines+markers",
              name: "Runtime",
              x: data.delta.delta,
              y: data.delta.mean,
              marker: { color: "#2563eb" },
              line: { color: "#2563eb", width: 2 }
            },
            {
              type: "scatter",
              mode: "lines+markers",
              name: "Objective",
              x: data.delta.delta,
              y: data.delta.objective,
              yaxis: "y2",
              marker: { color: "#f97316" },
              line: { color: "#f97316", width: 2 }
            }
          ],
          Object.assign(layoutBase("Delta Sensitivity", "Runtime (s)"), {
            yaxis2: {
              title: "Objective",
              overlaying: "y",
              side: "right",
              showgrid: false
            },
            xaxis: { title: "delta", gridcolor: "rgba(25,51,65,0.10)" }
          })
        );

        renderPlot(
          "bm-tightness",
          [
            {
              type: "scatter",
              mode: "lines+markers",
              name: "Runtime",
              x: data.tightness.tightness,
              y: data.tightness.mean,
              marker: { color: "#2563eb" },
              line: { color: "#2563eb", width: 2 }
            },
            {
              type: "scatter",
              mode: "lines+markers",
              name: "Objective",
              x: data.tightness.tightness,
              y: data.tightness.objective,
              yaxis: "y2",
              marker: { color: "#f97316" },
              line: { color: "#f97316", width: 2 }
            }
          ],
          Object.assign(layoutBase("Constraint Tightness", "Runtime (s)"), {
            yaxis2: {
              title: "Objective",
              overlaying: "y",
              side: "right",
              showgrid: false
            },
            xaxis: { title: "tightness", gridcolor: "rgba(25,51,65,0.10)" }
          })
        );

        renderPlot(
          "bm-verification",
          [
            {
              type: "scatter",
              mode: "lines+markers",
              name: "Verify runtime",
              x: scaling.cert.n,
              y: scaling.cert.verify_mean,
              marker: { color: "#7c3aed" },
              line: { color: "#7c3aed", width: 2 }
            }
          ],
          Object.assign(layoutBase("Verification Runtime", "Seconds"), {
            xaxis: { type: "log", title: "Segments (log)", gridcolor: "rgba(25,51,65,0.10)" },
            yaxis: { type: "log", title: "Runtime (s, log)", gridcolor: "rgba(25,51,65,0.14)" }
          })
        );
      })
      .catch(function (err) {
        [
          "bm-scaling",
          "bm-overhead",
          "bm-cases",
          "bm-feasibility",
          "bm-throughput",
          "bm-delta",
          "bm-tightness",
          "bm-verification"
        ].forEach(function (id) {
          showFallbackMessage(id, "Interactive data unavailable. Static figure is shown below.");
        });
        console.error(err);
      });
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (document.getElementById("kr-exposure-usd")) {
      buildKeyResults();
    }
    if (document.getElementById("bm-scaling")) {
      buildBenchmarks();
    }
  });
})();
