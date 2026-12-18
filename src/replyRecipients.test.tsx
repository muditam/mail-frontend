// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest'
import {cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react'
import {QueryClient,QueryClientProvider} from '@tanstack/react-query'
import {MemoryRouter} from 'react-router-dom'
import App from './App'
import {api} from './api'
import {replyRecipients} from './composeState'
import type {Message} from './types'

afterEach(()=>{cleanup();vi.restoreAllMocks()})
const self='abhishek@muditam.in'
const outgoing:Message={id:'E1',mailboxIds:['sent'],from:[{email:self}],to:[{email:'harshit@muditam.in'},{email:'second@example.test'}],cc:[{email:'cc@example.test'}],bcc:[{email:'private@example.test'}],subject:'attachment test',preview:'test attach',receivedAt:'2026-12-18T08:00:00Z',isRead:true,hasAttachment:true,bodyText:'test attach',attachments:[{id:'attachment',name:'test.pdf',type:'application/pdf',size:100}]}
for(const folder of ['sent','starred','trash'])it(`Reply to own message from ${folder} targets original To and leaves Cc/Bcc empty`,async()=>{
 const message={...outgoing,mailboxIds:[folder==='starred'?'sent':folder]}
 vi.spyOn(api,'session').mockResolvedValue({user:{email:self},csrfToken:'csrf'})
 vi.spyOn(api,'mailboxes').mockResolvedValue(['inbox','sent','trash'].map(role=>({id:role,name:role,role,totalCount:1,unreadCount:0})))
 vi.spyOn(api,'messages').mockResolvedValue({messages:[message]})
 vi.spyOn(api,'message').mockResolvedValue(message)
 const send=vi.spyOn(api,'send').mockResolvedValue({submissionId:'S1',status:'queued'})
 const client=new QueryClient({defaultOptions:{queries:{retry:false}}})
 render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[`/mail/${folder}/E1`]}><App/></MemoryRouter></QueryClientProvider>)
 const buttons=await screen.findAllByRole('button',{name:'Reply'})
 fireEvent.click(buttons[buttons.length-1])
 const dialog=screen.getByRole('dialog')
 expect(within(dialog).getByRole('button',{name:'Remove To recipient harshit@muditam.in'})).toBeTruthy()
 expect(within(dialog).getByRole('button',{name:'Remove To recipient second@example.test'})).toBeTruthy()
 expect(within(dialog).queryByRole('button',{name:`Remove To recipient ${self}`})).toBeNull()
 expect(within(dialog).getByLabelText('Subject')).toHaveProperty('value','Re: attachment test')
 fireEvent.click(within(dialog).getByRole('button',{name:'Send'}))
 await waitFor(()=>expect(send).toHaveBeenCalled())
 expect(send.mock.calls[0][0]).toMatchObject({to:['harshit@muditam.in','second@example.test'],cc:[],bcc:[],attachmentIds:[]})
 expect(send.mock.calls[0][0].bodyText).toContain('> test attach')
 client.clear()
})
it('received mail replies to its sender, not the original To recipients',()=>{
 expect(replyRecipients({...outgoing,from:[{email:'sender@example.test'}],to:[{email:self}]},self)).toBe('sender@example.test')
})
it('matches own address ignoring case, deduplicates To, and excludes self when another recipient exists',()=>{
 expect(replyRecipients({...outgoing,from:[{email:'ABHISHEK@MUDITAM.IN'}],to:[{email:self},{email:'harshit@muditam.in'},{email:'HARSHIT@muditam.in'}]},self).toLowerCase()).toBe('harshit@muditam.in')
})
it('keeps self-only correspondence valid and never falls back to Bcc for empty To',()=>{
 expect(replyRecipients({...outgoing,to:[{email:self}]},self)).toBe(self)
 expect(replyRecipients({...outgoing,to:[]},self)).toBe('')
})
