// Study tasks on BrightStack's own demo sites (same origin, so it's our own test environment).
// A task is a list of steps. Each step names what the user is looking for in words a visitor would
// recognise; `css` only narrows where to look, the engine still has to find it on screen.

export const TASKS = [
  {
    id: 'salon-booking',
    site: 'Glow salon booking',
    url: '../booking-system-demo.html',
    goal: 'Book any treatment on any open day and time, with your name and mobile number.',
    steps: [
      { id: 'treatment', say: 'Choose a treatment', css: '.svc', pick: 'by-decision', price: el => num(el.querySelector('.mt')?.textContent) },
      { id: 'day', say: 'Choose a day', css: '.cal-day:not([disabled])', pick: 'first', fallback: ['Next month'] },
      { id: 'time', say: 'Choose a time', css: '.slot:not([disabled])', pick: 'first' },
      { id: 'name', say: 'Enter your name', fill: 'name', field: ['Name'] },
      { id: 'phone', say: 'Enter your mobile number', fill: 'phone', field: ['Phone'] },
      { id: 'book', say: 'Book the appointment', text: ['Book appointment'] },
    ],
    success: { selector: '#confirmBox.show', text: 'Appointment booked' },
    errorSelector: '#err',
  },
  {
    id: 'bakery-order',
    site: 'Noor Bakehouse',
    url: '../noor-bakehouse.html',
    goal: 'Put a Cardamom Bun and an Almond Croissant in the bag and check out.',
    steps: [
      { id: 'bun', say: 'Add a Cardamom Bun', css: '.add-btn', near: 'Cardamom Bun', via: ['Menu'] },
      { id: 'croissant', say: 'Add an Almond Croissant', css: '.add-btn', near: 'Almond Croissant', via: ['Menu'] },
      { id: 'bag', say: 'Open the bag', text: ['Bag'] },
      { id: 'checkout', say: 'Check out', text: ['Checkout', 'Confirm Slot'] },
    ],
    // The receipt must list exactly what was asked for: a stray item means the user mis-clicked.
    success: { selector: '#receiptModal', visible: true, text: ['Order #', '1x Cardamom Bun', '1x Almond Croissant'], notText: ['Sourdough', 'Focaccia', 'Loaf', 'Danish', '2x'] },
  },
]

function num(s) { const m = String(s || '').replace(/,/g, '').match(/(\d+)\s*$/) || String(s || '').match(/Rs\.?\s*([\d,]+)/i); return m ? Number(String(m[1]).replace(/,/g, '')) : Infinity }

export const taskById = id => TASKS.find(t => t.id === id)
