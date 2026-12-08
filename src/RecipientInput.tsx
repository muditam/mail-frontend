import {useEffect,useId,useRef,useState} from 'react'
import {X} from 'lucide-react'
import {z} from 'zod'

const split = (text:string) => text.split(/[,;\s]+/).filter(Boolean)
const valid = (email:string) => z.string().email().safeParse(email).success
function unique(values:string[]) {
  const seen=new Set<string>()
  return values.filter(value=>{const key=value.toLowerCase();if(seen.has(key))return false;seen.add(key);return true})
}

type Props={id:string;label:string;value:string;onChange:(value:string)=>void;onBlur:()=>void;inputRef?:(element:HTMLInputElement|null)=>void;invalid?:boolean;errorId?:string;disabled?:boolean;placeholder?:string}
/** Keeps the form's complete comma-separated value current, including uncommitted text. */
export function RecipientInput({id,label,value,onChange,onBlur,inputRef,invalid,errorId,disabled,placeholder}:Props){
  const [chips,setChips]=useState(()=>unique(split(value))),[text,setText]=useState('')
  const emitted=useRef(value),input=useRef<HTMLInputElement|null>(null),help=useId()
  useEffect(()=>{if(value!==emitted.current){setChips(unique(split(value)));setText('');emitted.current=value}},[value])
  const update=(next:string[],pending='')=>{
    const deduplicated=unique(next)
    setChips(deduplicated);setText(pending)
    const serialized=[...deduplicated,...(pending?[pending]:[])].join(', ')
    if(serialized!==emitted.current){emitted.current=serialized;onChange(serialized)}
  }
  const commit=()=>update([...chips,...split(text)])
  const type=(next:string)=>{
    if(/[,;\s]/.test(next)){
      const parts=split(next),complete=/[,;\s]$/.test(next)?parts:parts.slice(0,-1)
      update([...chips,...complete],/[,;\s]$/.test(next)?'':parts.at(-1)||'')
    }else update(chips,next)
  }
  const edit=(index:number)=>{
    update([...chips.filter((_,i)=>i!==index),...split(text)],chips[index])
    input.current?.focus()
  }
  const hasInvalid=chips.some(email=>!valid(email))
  return <div role="group" aria-label={`${label} recipients`} className={`recipient-input ${invalid||hasInvalid?'recipient-input-invalid':''}`}>
    {chips.map((email,index)=><span className={`recipient-chip ${valid(email)?'':'recipient-chip-invalid'}`} key={email.toLowerCase()}>
      <button className="recipient-chip-address" type="button" disabled={disabled} title={email} aria-label={`Edit ${label} recipient ${email}`} onClick={()=>edit(index)}>{email}</button>
      <button className="recipient-chip-remove" type="button" disabled={disabled} aria-label={`Remove ${label} recipient ${email}`} onClick={()=>{update(chips.filter((_,i)=>i!==index),text);input.current?.focus()}}><X size={12} aria-hidden="true"/></button>
    </span>)}
    <input id={id} ref={element=>{input.current=element;inputRef?.(element)}} value={text} disabled={disabled} autoComplete="off" autoCapitalize="none" spellCheck={false} inputMode="email" placeholder={chips.length?'Add recipient':placeholder} aria-invalid={invalid||hasInvalid} aria-describedby={[help,errorId].filter(Boolean).join(' ')}
      onChange={e=>{if((e.nativeEvent as InputEvent).isComposing){update(chips,e.target.value);return}type(e.target.value)}}
      onCompositionEnd={e=>type(e.currentTarget.value)}
      onBlur={()=>{commit();onBlur()}}
      onPaste={e=>{const pasted=e.clipboardData.getData('text');if(!pasted)return;e.preventDefault();const start=e.currentTarget.selectionStart??text.length,end=e.currentTarget.selectionEnd??text.length;update([...chips,...split(text.slice(0,start)+pasted+text.slice(end))])}}
      onKeyDown={e=>{
        if(e.nativeEvent.isComposing)return
        if(['Enter',',',';',' '].includes(e.key)){e.preventDefault();commit()}
        else if(e.key==='Tab'){commit()}
        else if(e.key==='Backspace'&&!text&&chips.length){e.preventDefault();edit(chips.length-1)}
      }}/>
    <span id={help} className="recipient-help">Use Enter, comma or Tab to add recipients. Select a chip to edit it.{hasInvalid?' Check the highlighted email addresses.':''}</span>
  </div>
}
