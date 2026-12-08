import type {DeliveryReport} from './types'

export function DeliveryReportCard({report}:{report?:DeliveryReport}){
 if(!report?.recipients.length)return null
 const failed=report.recipients.filter(r=>r.action==='failed'), delayed=report.recipients.filter(r=>r.action==='delayed')
 const subject=report.originalSubject?<> “{report.originalSubject}”</>:null
 return <section className={`delivery-report ${failed.length?'failed':'delayed'}`} aria-label="Delivery report">
  <h2>{failed.length?'Message not delivered':'Delivery delayed'}</h2>
  <p className="delivery-report-summary">
   {failed.length?<>Your message{subject} couldn’t be delivered to {failed.length===1?'this recipient':`these ${failed.length} recipients`}. This notice covers only the address{failed.length===1?'':'es'} listed below.</>
    :<>Your message{subject} hasn’t reached {delayed.length===1?'this recipient':`these ${delayed.length} recipients`} yet. Delivery is still being retried.</>}
  </p>
  <ul>{[...failed,...delayed].map(r=><li key={`${r.action}:${r.email}`}>
   <div className="delivery-report-recipient"><strong>{r.email}</strong><span className={`delivery-report-badge ${r.action}`}>{r.action==='failed'?'Failed':'Delayed'}</span></div>
   <p className="delivery-report-reason">{r.reason}</p>
   {r.hint&&<p className="delivery-report-hint">{r.hint}</p>}
   {(r.serverReply||r.status)&&<details><summary>Technical details</summary><dl>
    {r.serverReply&&<><dt>Server response</dt><dd><code>{r.serverReply}</code></dd></>}
    {r.status&&<><dt>Status code</dt><dd><code>{r.status}</code></dd></>}
    {r.remoteServer&&<><dt>Recipient’s server</dt><dd><code>{r.remoteServer}</code></dd></>}
   </dl></details>}
  </li>)}</ul>
 </section>
}
