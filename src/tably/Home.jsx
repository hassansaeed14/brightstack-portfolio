import { Qr, orderUrl } from './ui.jsx'
import { money } from './data.js'

export default function Home({ owner }) {
  const { rid, restaurant, orders = [], menu = [] } = owner
  const open = orders.filter(o => o.status !== 'served').length
  const sales = orders.reduce((s, o) => s + (o.total || 0), 0)
  const url = rid ? orderUrl(rid, 1) : ''
  return (
    <div className="home">
      <section className="hero">
        <div className="hero-copy">
          <h1>Order at the table. Cook from a live board. Run it all from one dashboard.</h1>
          <p className="hero-sub">
            Tably is a working restaurant system. Customers scan a QR code and order from their phone,
            the order appears on the kitchen screen in under a second, and the owner edits the menu and
            watches today’s sales. This is the real thing, on a real database, not a mockup.
          </p>
          <p className="hero-note">
            You’ve just been given your own copy of <strong>{restaurant?.name || 'a demo restaurant'}</strong>, with {menu.length || 14} dishes.
            Nobody else sees your orders.
          </p>
        </div>
        <div className="try">
          <Qr text={url || 'https://hassansaeed14.github.io/brightstack-portfolio/tably/'} size={176} label="QR code to order from table 1 on your phone" />
          <div>
            <h2>Try it in 30 seconds</h2>
            <ol>
              <li>Open the <a href="#/kitchen">kitchen board</a> on this screen.</li>
              <li>Scan this code with your phone camera. It’s table 1.</li>
              <li>Order something and watch the ticket arrive here.</li>
            </ol>
            <p className="small">No phone nearby? <a href={`#/order/${rid}/1`} target="_blank" rel="noopener">Open table 1 in a new tab</a>, or use “Simulate a rush” in the kitchen.</p>
          </div>
        </div>
      </section>

      <section className="views" aria-label="The three screens">
        <a className="view view-cust" href={`#/order/${rid}/1`} target="_blank" rel="noopener">
          <span className="view-k">For customers</span>
          <h2>Table menu</h2>
          <p>Photos, prices, a cart and a note for the kitchen. After ordering, a live tracker shows Received, Cooking, Ready.</p>
          <span className="view-go">Open table 1</span>
        </a>
        <a className="view view-kds" href="#/kitchen">
          <span className="view-k">For the kitchen</span>
          <h2>Live order board</h2>
          <p>New tickets land with a chime and a timer. One tap moves them on, and the customer’s phone updates at the same moment.</p>
          <span className="view-go">{open ? `${open} open ${open === 1 ? 'order' : 'orders'}` : 'Open the kitchen'}</span>
        </a>
        <a className="view view-own" href="#/admin">
          <span className="view-k">For the owner</span>
          <h2>Menu and today’s numbers</h2>
          <p>Change a price or mark a dish sold out and every open menu changes instantly. Sales by hour, best sellers and kitchen times.</p>
          <span className="view-go">{orders.length ? `${money(sales)} today` : 'Open the dashboard'}</span>
        </a>
      </section>

      <section className="built">
        <h2>How it’s built</h2>
        <dl>
          <div><dt>Live updates</dt><dd>Firestore real-time listeners. The kitchen, the customer and the owner all read the same order, so nobody refreshes anything.</dd></div>
          <div><dt>Accounts</dt><dd>Firebase Authentication. Each visitor is signed in quietly as a guest and owns one restaurant.</dd></div>
          <div><dt>Security</dt><dd>Database rules, not just hidden buttons: customers can create an order and read only their own; only the owner can see the board, change a status or edit the menu.</dd></div>
          <div><dt>Front end</dt><dd>React, built with Vite. Works on phones, tablets and the big screen in the kitchen, with keyboard and screen-reader support.</dd></div>
        </dl>
        <p>Want this for your restaurant, with your menu, your name and your own login? <a href="../index.html#contact">Talk to BrightStack Co.</a></p>
      </section>
    </div>
  )
}
