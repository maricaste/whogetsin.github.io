/* ---------- International ticket affordability ---------- */

(async function(){
  const canvas = document.getElementById('affordabilityChart');
  const region = document.getElementById('affordabilityRegion');
  const price = document.getElementById('affordabilityPrice');
  const sort = document.getElementById('affordabilitySort');
  const count = document.getElementById('affordabilityCount');
  const status = document.getElementById('affordabilityStatus');
  const table = document.getElementById('affordabilityTable');

  let chart;
  let rows = [];

  // Read CSV fields, including quoted names containing commas.
  function splitCSV(line){
    return line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
      .map(v => v.replace(/^"|"$/g, '').replace(/""/g, '"').trim());
  }

  try{
    const response = await fetch('data/affordability.csv');

    if(!response.ok) throw new Error('Could not load data');

    const csv = await response.text();
    const lines = csv.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
    const headers = splitCSV(lines.shift());

    rows = lines.map(line => {
      const values = splitCSV(line);

      return Object.fromEntries(
        headers.map((header, i) => [header, values[i]])
      );
    });

    if(!rows.length) throw new Error('Dataset is empty');

  }catch(error){
    status.textContent = 'Unable to load affordability data.';
    return;
  }

  const styles = getComputedStyle(document.documentElement);
  const textColor = styles.getPropertyValue('--text').trim();
  const lineColor = styles.getPropertyValue('--line').trim();

  function render(){

    const ticketPrice = Number(price.value);

    let filtered = rows
      .filter(r => region.value === 'all' ||
        r.confederation === region.value)
      .map(r => {
        const gni = Number(r.gni_per_capita_usd);

        return {
          ...r,
          gni: gni > 0 ? gni : null,
          percentage: gni > 0 ? ticketPrice / gni * 100 : null
        };
      });

    filtered.sort((a, b) => {
      if(a.percentage === null && b.percentage === null) return 0;
      if(a.percentage === null) return 1;
      if(b.percentage === null) return -1;

      if(sort.value === 'ascending'){
        return a.percentage - b.percentage;
      }

      return b.percentage - a.percentage;
    });

    const valid = filtered.filter(r => r.percentage !== null);

    const displayed = count.value === 'all'
      ? filtered
      : valid.slice(0, Number(count.value));

    const labels = displayed.map(r =>
      r.data_status === 'uk_proxy'
        ? r.country + ' (UK proxy)'
        : r.percentage === null
          ? r.country + ' (No data)'
          : r.country
    );

    if(chart) chart.destroy();

    canvas.parentElement.style.height =
      Math.max(280, displayed.length * 32 + 80) + 'px';

    chart = new Chart(canvas, {
      type: 'bar',

      data: {
        labels: labels,

        datasets: [{
          label: 'Percentage of annual GNI per capita',

          data: displayed.map(r => r.percentage),

          backgroundColor: displayed.map(r =>
            r.percentage === null ? '#777777' :
            r.percentage >= 100 ? '#fdae6b' : '#4292c6'
          ),

          borderRadius: 4,
          maxBarThickness: 22
        }]
      },

      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,

        plugins: {
          legend: {
            display: false
          },

          tooltip: {
            callbacks: {
              label: item =>
                item.raw.toFixed(2) + '% of annual GNI per capita',

              afterLabel: item => {
                const r = displayed[item.dataIndex];

                return [
                  'Ticket price: $' + ticketPrice.toLocaleString('en-US'),
                  '2025 GNI per capita: $' + r.gni.toLocaleString('en-US'),
                  r.data_status === 'uk_proxy'
                    ? 'United Kingdom proxy data'
                    : 'World Bank reported data'
                ];
              }
            }
          }
        },

        scales: {
          x: {
            beginAtZero: true,

            title: {
              display: true,
              text: 'Ticket price as a percentage of annual GNI per capita',
              color: textColor
            },

            ticks: {
              color: textColor,
              callback: value => value + '%'
            },

            grid: {
              color: lineColor
            }
          },

          y: {
            ticks: {
              color: textColor,
              autoSkip: false
            },

            grid: {
              display: false
            }
          }
        }
      }
    });

    const missing = filtered.length - valid.length;

    status.textContent =
      `Showing ${displayed.length} of ${filtered.length} teams. ` +
      `${missing} team(s) without 2025 income data.`;

    canvas.setAttribute(
      'aria-label',
      `Horizontal bar chart comparing a $${ticketPrice} ticket ` +
      `with 2025 GNI per capita. A data table follows the chart.`
    );

    // Accessible data table.
    table.replaceChildren();

    filtered.forEach(r => {
      const tr = document.createElement('tr');

      const values = [
        r.country,
        r.gni === null
          ? 'No data'
          : '$' + r.gni.toLocaleString('en-US'),
        r.percentage === null
          ? 'No data'
          : r.percentage.toFixed(2) + '%',
        r.data_status === 'uk_proxy'
          ? 'UK proxy'
          : r.data_status === 'missing'
            ? 'Unavailable'
            : 'Reported'
      ];

      values.forEach((value, i) => {
        const cell = document.createElement(i === 0 ? 'th' : 'td');

        if(i === 0) cell.scope = 'row';

        cell.textContent = value;
        tr.appendChild(cell);
      });

      table.appendChild(tr);
    });
  }

  [region, price, sort, count].forEach(control =>
    control.addEventListener('change', render)
  );

  render();
})();
