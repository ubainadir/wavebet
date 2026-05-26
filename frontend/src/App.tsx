import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";
const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#a855f7";
const ABI = [
  { name:"create", type:"function", stateMutability:"nonpayable", inputs:[{name:"question",type:"string"},{name:"duration",type:"uint256"}], outputs:[{type:"uint256"}] },
  { name:"bet", type:"function", stateMutability:"payable", inputs:[{name:"id",type:"uint256"},{name:"yes",type:"bool"}], outputs:[] },
  { name:"resolve", type:"function", stateMutability:"nonpayable", inputs:[{name:"id",type:"uint256"},{name:"result",type:"uint8"}], outputs:[] },
  { name:"claim", type:"function", stateMutability:"nonpayable", inputs:[{name:"id",type:"uint256"}], outputs:[] },
  { name:"markets", type:"function", stateMutability:"view", inputs:[{name:"id",type:"uint256"}], outputs:[{type:"string"},{type:"uint256"},{type:"uint256"},{type:"uint256"},{type:"uint8"},{type:"bool"},{type:"address"}] },
  { name:"totalMarkets", type:"function", stateMutability:"view", inputs:[], outputs:[{type:"uint256"}] },
] as const;
const s: Record<string, React.CSSProperties> = {
  page:{minHeight:"100vh",background:"#080b14",color:"#e2e8f0",fontFamily:"Inter,sans-serif",padding:"24px"},
  header:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:32},
  title:{fontSize:24,fontWeight:700,color:ACCENT},
  tabs:{display:"flex",gap:8,marginBottom:24},
  tab:(a:boolean)=>({padding:"8px 20px",borderRadius:8,border:"none",cursor:"pointer",background:a?ACCENT:"#1e2533",color:a?"#000":"#94a3b8",fontWeight:600}),
  card:{background:"#111827",borderRadius:12,padding:20,marginBottom:16,border:"1px solid #1e2533"},
  label:{display:"block",fontSize:13,color:"#94a3b8",marginBottom:6},
  input:{width:"100%",background:"#1e2533",border:"1px solid #374151",borderRadius:8,padding:"10px 14px",color:"#e2e8f0",fontSize:14,boxSizing:"border-box" as const,marginBottom:14},
  btn:{background:ACCENT,color:"#000",border:"none",borderRadius:8,padding:"10px 20px",fontWeight:700,cursor:"pointer",fontSize:14},
};
function MarketCard({id}:{id:bigint}){
  const {data}=useReadContract({address:ADDR,abi:ABI,functionName:"markets",args:[id]});
  const {writeContract,data:hash,isPending}=useWriteContract();
  const {isLoading}=useWaitForTransactionReceipt({hash});
  const [betAmt,setBetAmt]=useState("0.01");
  if(!data)return null;
  const [question,yesPool,noPool,endsAt,result,resolved]=data as [string,bigint,bigint,bigint,number,boolean,string];
  const ended=Date.now()/1000>=Number(endsAt);
  const total=Number(yesPool)+Number(noPool);
  const yesPct=total>0?Math.round(Number(yesPool)*100/total):50;
  return(<div style={s.card}>
    <div style={{fontWeight:700,marginBottom:6}}>🎯 {question}</div>
    <div style={{display:"flex",gap:16,marginBottom:8,fontSize:13}}>
      <span style={{color:"#4ade80"}}>YES: {formatEther(yesPool)} ETH ({yesPct}%)</span>
      <span style={{color:"#f87171"}}>NO: {formatEther(noPool)} ETH ({100-yesPct}%)</span>
    </div>
    {resolved?<div style={{fontSize:12,color:ACCENT}}>Resolved: {result===1?"YES ✅":"NO ❌"} — <button style={{background:"none",border:"none",color:ACCENT,cursor:"pointer",fontWeight:700,fontSize:12}} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"claim",args:[id]})}>Claim</button></div>
    :ended?<div style={{fontSize:12,color:"#64748b"}}>Awaiting resolution...</div>
    :<div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap" as const}}>
      <input type="number" value={betAmt} onChange={e=>setBetAmt(e.target.value)} style={{background:"#1e2533",border:"1px solid #374151",borderRadius:6,padding:"6px 10px",color:"#e2e8f0",fontSize:12,width:100}} step="0.001"/>
      <button style={{background:"#4ade80",color:"#000",border:"none",borderRadius:6,padding:"6px 12px",fontWeight:700,cursor:"pointer",fontSize:12,opacity:isPending||isLoading?.6:1}} disabled={isPending||isLoading} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"bet",args:[id,true],value:parseEther(betAmt||"0")})}>Bet YES</button>
      <button style={{background:"#f87171",color:"#000",border:"none",borderRadius:6,padding:"6px 12px",fontWeight:700,cursor:"pointer",fontSize:12,opacity:isPending||isLoading?.6:1}} disabled={isPending||isLoading} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"bet",args:[id,false],value:parseEther(betAmt||"0")})}>Bet NO</button>
    </div>}
  </div>);
}
export default function App(){
  const {isConnected}=useAccount();
  const [tab,setTab]=useState<"markets"|"create">("markets");
  const [form,setForm]=useState({question:"",days:"3"});
  const {data:total}=useReadContract({address:ADDR,abi:ABI,functionName:"totalMarkets"});
  const {writeContract,data:hash,isPending}=useWriteContract();
  const {isLoading}=useWaitForTransactionReceipt({hash});
  const allIds=total?Array.from({length:Number(total)},(_,i)=>BigInt(i)):[];
  return(<div style={s.page}>
    <div style={s.header}><div><div style={s.title}>🎯 WaveBet</div><div style={{fontSize:13,color:"#64748b"}}>Prediction market • {total?.toString()??0} markets</div></div><ConnectButton/></div>
    {!isConnected?<div style={{textAlign:"center",padding:60,color:"#64748b"}}>Connect wallet to bet</div>:(
    <><div style={s.tabs}>
      <button style={s.tab(tab==="markets")} onClick={()=>setTab("markets")}>Markets</button>
      <button style={s.tab(tab==="create")} onClick={()=>setTab("create")}>Create Market</button>
    </div>
    {tab==="markets"&&<div>{allIds.length?[...allIds].reverse().map(id=><MarketCard key={id.toString()} id={id}/>):<div style={{color:"#64748b",padding:20}}>No markets yet</div>}</div>}
    {tab==="create"&&<div style={s.card}>
      <div style={{fontWeight:700,marginBottom:16}}>Create Prediction Market</div>
      <label style={s.label}>Question (yes/no)</label><input style={s.input} value={form.question} onChange={e=>setForm({...form,question:e.target.value})} placeholder="Will ETH reach $10k by 2025?"/>
      <label style={s.label}>Duration (days)</label><input type="number" style={s.input} value={form.days} onChange={e=>setForm({...form,days:e.target.value})} min="1"/>
      <button style={{...s.btn,opacity:isPending||isLoading?.6:1}} disabled={isPending||isLoading} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"create",args:[form.question,BigInt(Number(form.days)*86400)]})}>
        {isPending||isLoading?"Creating...":"Create Market 🎯"}
      </button>
    </div>}
    </>)}
  </div>);
}