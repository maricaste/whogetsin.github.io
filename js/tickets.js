/* ---------- Ticket prices (tickets.html) ----------
   Reads data/tickets.csv: date,category,price_usd,source */
(async function(){
  const s=document.getElementById('ticketStatus');
   const priceMode=document.getElementById('priceMode');
  let rows=[];

  try{
    rows=parseCSV(await load('data/tickets.csv'));
  }catch(e){}

  if(!rows.length){
    s.textContent="No ticket data yet. Add rows to data/tickets.csv.";
    return;
  }

     /* Accessible historical ticket price table */
  const historicalTable =
    document.getElementById('historicalTicketTable');

  if(historicalTable){
    historicalTable.replaceChildren();

    const formatUSD = value =>
      value == null || String(value).trim() === '' ||
      !Number.isFinite(Number(value))
        ? 'No data'
        : Number(value).toLocaleString('en-US', {
            style: 'currency',
            currency: 'USD'
          });

    [...rows].sort((a,b) => Number(a.date)-Number(b.date))
      .forEach(r => {
        const tr = document.createElement('tr');

        const values = [
          r.date,
          formatUSD(r.price_usd),
          formatUSD(r.price_adjusted_usd)
        ];

        values.forEach((value,i) => {
          const cell = document.createElement(i === 0 ? 'th' : 'td');

          if(i === 0) cell.scope = 'row';

          cell.textContent = value;
          tr.appendChild(cell);
        });

        historicalTable.appendChild(tr);
      });
  }

  const dates=[...new Set(rows.map(r=>r.date))]
    .sort((a,b)=>Number(a)-Number(b));

  const cats=[...new Set(rows.map(r=>r.category))];

  const pal=['#4292c6','#e6550d','#a3e635',
             '#d9a520','#9ecae1','#8a5a9e'];
   function getPrices(category,column){
      return dates.map(d=>{
         const r=rows.find(x=>x.date===d&&x.category===category);
         const value=r?.[column];
         
         if(value==null ||
            String(value).trim()==='' ||
            !Number.isFinite(Number(value))){
            return null;
         }
         return Number(value);
      });
   }

  const chart=new Chart(document.getElementById('ticketChart'),{
    type:'line',

    data:{
      labels:dates,

      datasets:cats.map((c,i)=>({
        label:c,
        borderColor:pal[i%pal.length],
        backgroundColor:pal[i%pal.length],
        borderWidth:3,
        tension:0,
        fill:false,
        spanGaps:false,

        pointRadius:dates.map(d=>d==='2026'?7:4),
         pointBackgroundColor:dates.map(d=>d==='2026'?'#fdae6b':pal[i%pal.length]),
         pointBorderColor:dates.map(d=>d==='2026'?'#fdae6b':pal[i%pal.length]),
         pointHoverRadius:8,

         data:getPrices(c,priceMode?.value || 'price_usd')
         
      }))
    },

    options:{
      responsive:true,

      interaction:{
        mode:'nearest',
        intersect:false
      },

      plugins:{
        legend:{
          labels:{color:'#eef2ec'}
        },

        tooltip:{
          callbacks:{
            title:items=>'World Cup '+items[0].label,
            label:item=>item.dataset.label+': $'+
              item.raw.toLocaleString('en-US')
          }
        }
      },

      scales:{
        x:{
          title:{
            display:true,
            text:'World Cup year',
            color:'#eef2ec'
          },
          ticks:{color:'#eef2ec'},
          grid:{display:false}
        },

        y:{
           beginAtZero:true,
           suggestedMax:7000,
           title:{
              display:true,
              text:priceMode?.value==='price_adjusted_usd'
                 ? 'Ticket price (July 2026 USD)'
                 : 'Ticket price (nominal USD)',
              color:'#eef2ec'
           },
          ticks:{
            color:'#eef2ec',
            callback:value=>'$'+value.toLocaleString('en-US')
          },
          grid:{color:'#262c26'}
        }
      }
    }
  });

  priceMode?.addEventListener('change',()=>{
    const column=priceMode.value;

    chart.data.datasets.forEach((dataset,i)=>{
      dataset.data=getPrices(cats[i],column);
    });

    chart.options.scales.y.title.text=
      column==='price_adjusted_usd'
        ? 'Ticket price (July 2026 USD)'
        : 'Ticket price (nominal USD)';

    chart.update();
  });
})();
