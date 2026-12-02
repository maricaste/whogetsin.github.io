/* ---------- Ticket prices (tickets.html) ----------
   Reads data/tickets.csv: date,category,price_usd,source */
(async function(){
  const s=document.getElementById('ticketStatus');
  let rows=[];

  try{
    rows=parseCSV(await load('data/tickets.csv'));
  }catch(e){}

  if(!rows.length){
    s.textContent="No ticket data yet. Add rows to data/tickets.csv.";
    return;
  }

  const dates=[...new Set(rows.map(r=>r.date))]
    .sort((a,b)=>Number(a)-Number(b));

  const cats=[...new Set(rows.map(r=>r.category))];

  const pal=['#4292c6','#e6550d','#a3e635',
             '#d9a520','#9ecae1','#8a5a9e'];

  new Chart(document.getElementById('ticketChart'),{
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

        data:dates.map(d=>{
          const r=rows.find(x=>x.date===d&&x.category===c);

          if(!r || r.price_usd==null ||
             String(r.price_usd).trim()==='' ||
             !Number.isFinite(Number(r.price_usd))){
            return null;
          }

          return Number(r.price_usd);
        })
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
          title:{
            display:true,
            text:'Ticket price (nominal USD)',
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
})();
