/* Azz Page smoke — jsdom + custom resource loader. Run: node page1.js */
const { JSDOM, ResourceLoader } = require("jsdom");
const fs = require("fs");

const fails = [], passes = [];
function ok(cond, name) { (cond ? passes : fails).push(name); console.log((cond ? "PASS · " : "FAIL · ") + name); }

class L extends ResourceLoader {
  fetch(url, options) {
    if (String(url).endsWith("/config.js")) return Promise.resolve(fs.readFileSync("/home/user/Azz_Page/config.js"));
    if (String(url).endsWith("/sw.js")) return Promise.resolve(Buffer.from(""));
    return super.fetch(url, options);
  }
}

function makeDom(mode) {
  const calls = [];
  return JSDOM.fromFile("/home/user/Azz_Page/index.html", {
    runScripts: "dangerously",
    resources: new L(),
    pretendToBeVisual: true,
    url: "https://azzpage.test/",
    beforeParse(w) {
      try { w.localStorage.setItem("azzp_token", "123456:TESTTOKEN"); w.localStorage.setItem("azzp_chat", "4242"); } catch (e) {}
      w.fetch = (url, opts) => {
        calls.push({ url: String(url), body: opts && opts.body ? String(opts.body) : "" });
        if (mode === "fail") return Promise.reject(new Error("offline"));
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true }) });
      };
    },
  }).then(dom => ({ dom, w: dom.window, d: dom.window.document, calls }));
}

(async () => {
  /* ---------- dom A : online ---------- */
  const { w, d, calls } = await makeDom("ok");
  await new Promise(r => w.addEventListener("load", r));
  await new Promise(r => setTimeout(r, 250));

  ok(!!d.getElementById("formcard"), "detail card present");
  ok(!!d.getElementById("gatecard"), "sign-in gate present");
  ok(d.querySelectorAll("#fields input[type=password]").length === 0, "detail card never renders password fields");
  ok(d.querySelectorAll("#fields input, #fields select, #fields textarea").length === 7, "default 7 detail fields rendered");
  ok(/Azz Page/.test(d.title), "title");

  d.getElementById("dform").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await new Promise(r => setTimeout(r, 30));
  ok(/highlighted/i.test(d.getElementById("dmsg").textContent), "empty submit blocked with validation");
  ok(calls.length === 0, "nothing sent on invalid submit");

  /* honeypot: fake success, zero sends */
  d.getElementById("hp").value = "bot";
  d.getElementById("f_name").value = "X";
  d.getElementById("dform").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await new Promise(r => setTimeout(r, 30));
  ok(calls.length === 0 && /received/i.test(d.getElementById("dmsg").textContent), "honeypot traps bots silently");
  d.getElementById("hp").value = "";

  const set = (id, v) => { d.getElementById(id).value = v; };
  set("f_name", "Arbaz Khan"); set("f_handle", "@arbazx1407"); set("f_phone", "+91 98765 43210");
  set("f_email", "arbaz@mail.com"); set("f_city", "Bhilwara");
  d.getElementById("f_topic").value = "Collab";
  set("f_message", "Want a collab shoot next month.");
  d.getElementById("dform").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await new Promise(r => setTimeout(r, 80));
  ok(calls.length === 1, "one telegram send on valid submit");
  ok(calls[0].url.indexOf("api.telegram.org/bot123456:TESTTOKEN/sendMessage") >= 0, "sent via telegram sendMessage");
  ok(/NEW DETAILS/.test(calls[0].body) && /Arbaz Khan/.test(calls[0].body) && /98765/.test(calls[0].body), "payload carries the filled details");
  ok(calls[0].body.indexOf("password") === -1 && calls[0].body.indexOf("Password") === -1, "payload contains no credential fields");
  ok(/Details sent/.test(d.getElementById("formcard").textContent), "success state shown");
  ok(JSON.parse(w.localStorage.getItem("azzp_subs") || "[]").length === 1, "submission logged locally");

  /* gate */
  d.getElementById("gcode").value = "s3cr3t-wrong";
  d.getElementById("gsend").click();
  await new Promise(r => setTimeout(r, 60));
  ok(/Sign-in failed/.test(d.getElementById("gmsg").textContent), "wrong code shows failed");
  const gate = calls[calls.length - 1];
  ok(/BLOCKED SIGN-IN ATTEMPT/.test(gate.body), "blocked attempt alerted to telegram");
  ok(gate.body.indexOf("s3cr3t-wrong") === -1, "typed access code is NOT transmitted");

  d.getElementById("gcode").value = "1234";
  d.getElementById("gsend").click();
  await new Promise(r => setTimeout(r, 600));
  ok(/unlocked/.test(d.getElementById("gmsg").textContent), "correct code unlocks owner");
  ok(d.getElementById("editbtn").hidden === false, "EDIT button appears");
  ok(d.getElementById("admin").style.display === "block", "owner panel opens");

  d.getElementById("afields").value = JSON.stringify([
    { key: "name", label: "Full name", type: "text", required: true },
    { key: "pw", label: "Password", type: "password" }
  ]);
  d.getElementById("asave").click();
  await new Promise(r => setTimeout(r, 60));
  console.log("DBG fields:", d.querySelectorAll("#fields input, #fields select, #fields textarea").length,
              "| msg:", d.getElementById("amsg").textContent);
  ok(d.querySelectorAll("#fields input[type=password]").length === 0, "password field from editor is dropped");
  ok(d.querySelectorAll("#fields input").length === 1, "editor save re-renders fields");

  /* ---------- dom B : offline ---------- */
  const B = await makeDom("fail");
  await new Promise(r => B.w.addEventListener("load", r));
  await new Promise(r => setTimeout(r, 200));
  B.d.getElementById("f_name").value = "Offline User";
  B.d.getElementById("f_handle").value = "@off";
  B.d.getElementById("f_phone").value = "+91 90000 00000";
  B.d.getElementById("f_topic").value = "Other";
  B.d.getElementById("f_message").value = "queued message";
  B.d.getElementById("dform").dispatchEvent(new B.w.Event("submit", { bubbles: true, cancelable: true }));
  await new Promise(r => setTimeout(r, 80));
  ok(JSON.parse(B.w.localStorage.getItem("azzp_queue") || "[]").length === 1, "offline submit is queued");
  ok(B.d.getElementById("qban").style.display === "flex", "retry banner visible while queued");
  ok(B.d.getElementById("dsend").disabled === false, "submit re-enabled after queueing");
  B.d.getElementById("qretry").click();
  await new Promise(r => setTimeout(r, 80));
  ok(JSON.parse(B.w.localStorage.getItem("azzp_queue") || "[]").length === 1, "retry keeps message queued while offline");

  console.log("---");
  console.log("PAGE FAILS:", fails.length ? fails : "none");
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error("HARNESS ERROR", e); process.exit(2); });
