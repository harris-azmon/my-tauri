import * as VTable from '@visactor/vtable';

const { invoke, Channel } = window.__TAURI__.core;

let greetInputEl;
let greetMsgEl;

async function greet() {
  // Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
  greetMsgEl.textContent = await invoke("greet", { name: greetInputEl.value });
}

window.addEventListener("DOMContentLoaded", async () => {
  greetInputEl = document.querySelector("#greet-input");
  greetMsgEl = document.querySelector("#greet-msg");
  const greetForm = document.querySelector("#greet-form");
  if (greetForm) {
    greetForm.addEventListener("submit", (e) => {
      e.preventDefault();
      greet();
    });
  }

  // Fetch records from Rust
  const records = await invoke("get_records");

  // Initialize randomVal for all records to 0 so the column isn't empty
  records.forEach(r => r.randomVal = 0);

  // Initialize VTable
  const option = {
    container: document.getElementById('tableContainer'),
    records,
    columns,
    widthMode: 'standard'
  };

  const tableInstance = new VTable.ListTable(option);

  const channel = new Channel();
  channel.onmessage = ({ row, val }) => {
    // VTable detects changes by reference. We need to create a new array.
    // Also updating the row object ensuring reactivity if VTable checks row refs.
    records[row] = { ...records[row], randomVal: val };
    tableInstance.setRecords([...records]);
  };

  invoke('start_random_updates', { channel });

  tableInstance.on(VTable.ListTable.EVENT_TYPE.BUTTON_CLICK, (e) => {
    const record = tableInstance.getRecordByCell(e.col, e.row);
    console.log('Button clicked:', e.col, e.row, record);
  });
});

const columns = [
  {
    field: '230517143221027',
    title: 'Order ID',
    width: 'auto'
  },
  {
    field: '230517143221030',
    title: 'Customer ID',
    width: 'auto'
  },
  {
    field: '230517143221032',
    title: 'Product Name',
    width: 'auto'
  },
  {
    field: '230517143221023',
    title: 'Category',
    width: 'auto'
  },
  {
    field: '230517143221034',
    title: 'Sub-Category',
    width: 'auto'
  },
  {
    field: '230517143221037',
    title: 'Region',
    width: 'auto'
  },
  {
    field: '230517143221024',
    title: 'City',
    width: 'auto'
  },
  {
    field: '230517143221029',
    title: 'Order Date',
    width: 'auto'
  },
  {
    field: '230517143221042',
    title: 'Quantity',
    width: 'auto'
  },
  {
    field: '230517143221040',
    title: 'Sales',
    width: 'auto'
  },
  {
    field: '230517143221041',
    title: 'Profit',
    width: 'auto'
  },
  {
    field: 'action',
    title: 'Action',
    cellType: 'button',
    text: 'Select',
    width: 'auto'
  },
  {
    field: 'randomVal',
    title: 'Random Value',
    width: 'auto'
  }
];
