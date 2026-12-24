// The terms and the privacy notice. Change UPDATED whenever the words change.
const UPDATED = '22 December 2026';
const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const TERMS = (who) => `<h1>Terms of use</h1><p class="when">Updated ${UPDATED}</p>
<p class="lead">Paskan is a free page that shows your own wallet QRs and wish list to people you send it to. These are the rules for using it.</p>
<h2>What Paskan is not</h2><p>Paskan is not a bank, an e-wallet or a payment service. It never holds, moves or sees money. Every payment happens inside your own app, such as GCash, Maya, GoTyme or your bank, under that app's rules. Paskan is independent and is not connected with, or approved by, any of them.</p>
<h2>If you make a tree</h2><ul><li>Add only wallets and accounts that are yours, or that you have permission to share.</li><li>Do not pretend to be someone else, a company, a charity or a government office.</li><li>Do not use Paskan for scams, investments, gambling, selling illegal things, or anything against Philippine law.</li><li>Keep names, messages and wish links decent and safe for children.</li><li>If you are under 18, ask a parent or guardian first, and use their wallet or one they agreed to.</li><li>Keep your edit link private. Anyone who has it can change or delete your tree, and we cannot recover it if you lose it.</li></ul>
<h2>If you send a gift</h2><ul><li>Check that the name in your payment app matches the person you know before you send. If it does not, stop and ask them directly.</li><li>We cannot reverse or refund a payment. If something goes wrong, contact your wallet or bank right away.</li><li>Wish links lead to other websites that we do not control.</li></ul>
<h2>Taking pages down</h2><p>Every page has a “Report this page” button. We may remove any page that breaks these rules or that someone reports as unsafe, without notice. You can delete your own tree at any time.</p>
<h2>No guarantees</h2><p>Paskan is free and offered as it is. We try to keep it running and correct, but we cannot promise that it will always be available or free of mistakes. As far as the law allows, we are not responsible for payments sent to the wrong person, lost edit links, or losses from using the page. Nothing here takes away rights that the law gives you.</p>
<h2>Changes and law</h2><p>If these terms change, the date above changes too. Philippine law applies.</p><h2>Contact</h2><p>${who}</p>`;

const PRIVACY = (who) => `<h1>Privacy notice</h1><p class="when">Updated ${UPDATED}</p>
<p class="lead">In short: we keep only what you put on your tree, anyone with your link can see it, and you can delete it at any time. There are no accounts, no ads and no trackers.</p>
<h2>Who can see your tree</h2><p>Your page is public to anyone who has the link or the QR. We ask search engines not to list it, but a person can forward it. A payment QR contains the account name and number your wallet put inside it. Use a nickname if you prefer, and leave out anything you would not hand to a stranger.</p>
<h2>What we keep, and why</h2><table><tr><th>What</th><th>Why</th><th>How long</th></tr>
<tr><td>Your name or nickname, message, wallet numbers, the text inside your payment QRs, wishes, tree design and the preview picture</td><td>To show your page</td><td>Until you delete it, or 180 days after your last change</td></tr>
<tr><td>A scrambled copy of your edit key</td><td>So only you can edit</td><td>Same as your tree</td></tr>
<tr><td>How many times the page was opened, and which wishes are taken. Not who opened or claimed them</td><td>To show you, and to avoid double gifts</td><td>Same as your tree</td></tr>
<tr><td>A scrambled form of the visitor's internet address, mixed with a random code that changes every day</td><td>To stop spam</td><td>About a day</td></tr>
<tr><td>The link name of a deleted tree, and its scrambled edit key</td><td>So a stranger cannot take over a QR you already sent</td><td>One year</td></tr>
<tr><td>Reports: the page and the reason. Not who sent it</td><td>To remove unsafe pages</td><td>Until the page is gone</td></tr></table>
<h2>What we never keep</h2><p>Your QR screenshots are read on your phone and never uploaded. A photo you add to a story, and the story pictures and videos you make, also stay on your phone. We never ask for a password, MPIN, OTP, ID or card number. If a page asks you for one, it is a scam.</p>
<h2>On your own phone</h2><p>Your browser remembers your draft, your edit key and the wishes you claimed. It uses no cookies. On a shared phone, clear the browser data for this site when you are done.</p>
<h2>Who else handles it</h2><p>The site runs on Cloudflare, which stores the data for us and handles the traffic, so it may be processed outside the Philippines. We do not sell or share your data with anyone else, unless the law requires it.</p>
<h2>Your rights</h2><p>Under the Data Privacy Act of 2012 you may ask what we hold about you, correct it, object to it, or have it deleted. The fastest way is your edit link, where you can change or delete everything at once. If someone put your details on a page without asking you, use “Report this page”. You may also complain to the National Privacy Commission at privacy.gov.ph.</p>
<h2>Who is responsible</h2><p>${who}</p>`;

export const LEGAL = { terms: ['Terms of use', TERMS], privacy: ['Privacy notice', PRIVACY] };
export function legalPage(which, contact) {
  const [title, body] = LEGAL[which],
    who = contact
      ? `Paskan is run by ${esc(contact).replace(/[^\s,<>]+@[^\s,<>]+/, (m) => `<a href="mailto:${m}">${m}</a>`)}.`
      : 'Contact details will be added here before Paskan opens to the public.';
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${title} | Paskan</title><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/style.css"></head><body class="legal"><nav><a href="/">Paskan</a><a href="/terms"${which === 'terms' ? ' aria-current="page"' : ''}>Terms</a><a href="/privacy"${which === 'privacy' ? ' aria-current="page"' : ''}>Privacy</a></nav><article>${body(who)}</article></body></html>`;
}
