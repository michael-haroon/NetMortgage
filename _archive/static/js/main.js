document.getElementById('calcBtn').addEventListener('click', () => {
 
  document.getElementById('fed_Taxable_Income').innerText = data.result;
  let formatted = data.result.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  console.log(formatted); // "$1,234.50"

  // const a = document.getElementById('inputA').value;
  // const b = document.getElementById('inputB').value;
 
});

function toggleTooltip() {
  const tooltip = document
}