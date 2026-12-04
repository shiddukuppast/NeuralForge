import { notFound } from 'next/navigation'
import { Training } from '@/components/neuralforge/training'
import { Rag } from '@/components/neuralforge/rag'
import { Comparison, Evaluation } from '@/components/neuralforge/evaluation'
import { Supporting } from '@/components/neuralforge/supporting'
export default async function Page({params}:{params:Promise<{section:string}>}){const {section}=await params;if(section==='training')return <Training/>;if(section==='rag')return <Rag/>;if(section==='comparison')return <Comparison/>;if(section==='evaluation')return <Evaluation/>;if(['models','history','documents','settings','documentation'].includes(section))return <Supporting section={section}/>;notFound()}
