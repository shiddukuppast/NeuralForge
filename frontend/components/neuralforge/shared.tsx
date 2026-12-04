import Link from 'next/link'
import { Network } from 'lucide-react'
import type { ReactNode } from 'react'
export function Brand(){return <Link href="/" className="brand"><span className="brand-icon"><Network size={19}/></span>NeuralForge<span className="sr-only"> home</span></Link>}
export function PageHeading({title,description,action}:{title:string;description:string;action?:ReactNode}){return <div className="page-heading"><div><h1>{title}</h1><p>{description}</p></div>{action}</div>}
export function PanelHeader({title,description,action}:{title:string;description?:string;action?:ReactNode}){return <div className="panel-header"><div><h2>{title}</h2>{description&&<p>{description}</p>}</div>{action}</div>}
export function DemoBadge(){return <span className="demo-badge">DEMO DATA</span>}
export const models = [{name:'Qwen2.5-0.5B-Instruct',size:'0.5B parameters',architecture:'Transformer',kind:'BASE MODEL'},{name:'SmolLM2-360M-Instruct',size:'360M parameters',architecture:'Transformer',kind:'BASE MODEL'},{name:'Qwen2.5 · Support LoRA',size:'0.5B parameters',architecture:'LoRA adapter',kind:'FINE-TUNED'}]
export const experiments = [{name:'Customer support assistant',model:'Qwen2.5-0.5B',method:'LoRA',status:'Completed',date:'May 21, 2026'},{name:'Technical documentation v2',model:'SmolLM2-360M',method:'LoRA',status:'Running',date:'May 20, 2026'},{name:'Product knowledge base',model:'Qwen2.5-0.5B',method:'LoRA',status:'Failed',date:'May 18, 2026'},{name:'Research summaries',model:'SmolLM2-360M',method:'LoRA',status:'Pending',date:'May 16, 2026'}]
