// @vitest-environment jsdom
import {useState} from 'react'
import {afterEach,expect,it,vi} from 'vitest'
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {QueryClient,QueryClientProvider} from '@tanstack/react-query'
import {RecipientInput} from './RecipientInput'
import {Composer} from './App'
import {api} from './api'

afterEach(()=>{cleanup();vi.restoreAllMocks()})
function Harness({initial=''}:{initial?:string}){
 const [value,setValue]=useState(initial)
 return <><label htmlFor="recipients">To</label><RecipientInput id="recipients" label="To" value={value} onChange={setValue} onBlur={()=>{}}/><output data-testid="value">{value}</output></>
}
const input=()=>screen.getByLabelText('To')
const value=()=>screen.getByTestId('value').textContent
it('commits comma, semicolon, Enter and blur; keeps partially typed text in the form value',()=>{
 render(<Harness/> )
 fireEvent.change(input(),{target:{value:'first@example.test,second@example.test;third@'}})
 expect(screen.getByRole('button',{name:'Remove To recipient first@example.test'})).toBeTruthy()
 expect(screen.getByRole('button',{name:'Remove To recipient second@example.test'})).toBeTruthy()
 expect(value()).toBe('first@example.test, second@example.test, third@')
 fireEvent.change(input(),{target:{value:'third@example.test'}})
 fireEvent.keyDown(input(),{key:'Enter'})
 expect(input()).toHaveProperty('value','')
 fireEvent.change(input(),{target:{value:'fourth@example.test'}});fireEvent.blur(input())
 expect(value()).toBe('first@example.test, second@example.test, third@example.test, fourth@example.test')
})
it('pastes multiple recipients, deduplicates within a field and retains invalid addresses visibly',()=>{
 render(<Harness initial="first@example.test"/>)
 fireEvent.paste(input(),{clipboardData:{getData:()=> 'FIRST@example.test; second@example.test\ninvalid-address\tthird@example.test'}})
 expect(value()).toBe('first@example.test, second@example.test, invalid-address, third@example.test')
 expect(screen.getByRole('button',{name:'Edit To recipient invalid-address'}).closest('.recipient-chip-invalid')).toBeTruthy()
 expect(input().getAttribute('aria-invalid')).toBe('true')
 expect(screen.getAllByRole('button',{name:/Remove To recipient/})).toHaveLength(4)
})
it('removes and edits one chip and uses Backspace to edit the last recipient',()=>{
 render(<Harness initial="one@example.test, two@example.test"/>)
 fireEvent.click(screen.getByRole('button',{name:'Remove To recipient one@example.test'}))
 expect(value()).toBe('two@example.test')
 fireEvent.keyDown(input(),{key:'Backspace'})
 expect(input()).toHaveProperty('value','two@example.test')
 expect(screen.queryByRole('button',{name:'Remove To recipient two@example.test'})).toBeNull()
 fireEvent.change(input(),{target:{value:'updated@example.test'}});fireEvent.keyDown(input(),{key:'Tab'})
 expect(value()).toBe('updated@example.test')
 fireEvent.click(screen.getByRole('button',{name:'Edit To recipient updated@example.test'}))
 expect(input()).toHaveProperty('value','updated@example.test')
})
it('does not submit the form on Enter or tokenize during IME composition',()=>{
 const submit=vi.fn(e=>e.preventDefault())
 render(<form onSubmit={submit}><Harness/></form>)
 fireEvent.change(input(),{target:{value:'person@example.test'}})
 fireEvent.keyDown(input(),{key:'Enter',isComposing:true})
 expect(screen.queryByRole('button',{name:'Remove To recipient person@example.test'})).toBeNull()
 fireEvent.keyDown(input(),{key:'Enter'})
 expect(screen.getByRole('button',{name:'Remove To recipient person@example.test'})).toBeTruthy()
 expect(submit).not.toHaveBeenCalled()
})
it('sends the exact To/Cc/Bcc arrays, including the last uncommitted recipient',async()=>{
 const send=vi.spyOn(api,'send').mockResolvedValue({submissionId:'S',status:'queued'})
 render(<QueryClientProvider client={new QueryClient()}><Composer onClose={()=>{}} onDone={()=>{}}/></QueryClientProvider>)
 fireEvent.change(input(),{target:{value:'one@example.test,two@example.test'}})
 fireEvent.click(screen.getByRole('button',{name:'Cc'}))
 fireEvent.paste(screen.getByLabelText('Cc'),{clipboardData:{getData:()=> 'cc1@example.test;cc2@example.test'}})
 fireEvent.click(screen.getByRole('button',{name:'Bcc'}))
 fireEvent.change(screen.getByLabelText('Bcc'),{target:{value:'private@example.test'}})
 fireEvent.click(screen.getByRole('button',{name:'Send'}))
 await waitFor(()=>expect(send).toHaveBeenCalledTimes(1))
 expect(send.mock.calls[0][0]).toMatchObject({to:['one@example.test','two@example.test'],cc:['cc1@example.test','cc2@example.test'],bcc:['private@example.test']})
})
it('blocks invalid recipients and allows correction without losing other chips',async()=>{
 const send=vi.spyOn(api,'send').mockResolvedValue({submissionId:'S',status:'queued'})
 render(<QueryClientProvider client={new QueryClient()}><Composer onClose={()=>{}} onDone={()=>{}}/></QueryClientProvider>)
 fireEvent.change(input(),{target:{value:'good@example.test,broken,'}})
 fireEvent.click(screen.getByRole('button',{name:'Send'}))
 await screen.findByText('Enter valid email addresses, separated by commas')
 expect(send).not.toHaveBeenCalled()
 fireEvent.click(screen.getByRole('button',{name:'Edit To recipient broken'}))
 fireEvent.change(input(),{target:{value:'fixed@example.test'}})
 fireEvent.keyDown(input(),{key:'Enter'})
 fireEvent.click(screen.getByRole('button',{name:'Send'}))
 await waitFor(()=>expect(send).toHaveBeenCalledTimes(1))
 expect(send.mock.calls[0][0].to).toEqual(['good@example.test','fixed@example.test'])
})
it('saves chip removal and unfinished input without losing other draft fields',async()=>{
 const save=vi.spyOn(api,'saveDraft').mockResolvedValue({draftId:'D2'})
 render(<QueryClientProvider client={new QueryClient()}><Composer initial={{draftId:'D1',to:'one@example.test, two@example.test',cc:'copy@example.test',bcc:'private@example.test',subject:'Keep subject',bodyText:'Keep body'}} onClose={()=>{}} onDone={()=>{}}/></QueryClientProvider>)
 fireEvent.click(screen.getByRole('button',{name:'Remove To recipient one@example.test'}))
 fireEvent.change(input(),{target:{value:'last@example.test'}})
 fireEvent.click(screen.getByRole('button',{name:'Save draft'}))
 await screen.findByText('Draft saved to Drafts.')
 expect(save).toHaveBeenCalledWith({draftId:'D1',to:['two@example.test','last@example.test'],cc:['copy@example.test'],bcc:['private@example.test'],subject:'Keep subject',bodyText:'Keep body',attachmentIds:[]})
})
it('replaces chip state when an external form reset provides a new value',()=>{
 const props={id:'reset-recipients',label:'To',onChange:vi.fn(),onBlur:vi.fn()}
 const {rerender}=render(<RecipientInput {...props} value="old@example.test"/>)
 rerender(<RecipientInput {...props} value="new@example.test"/>)
 expect(screen.queryByRole('button',{name:'Remove To recipient old@example.test'})).toBeNull()
 expect(screen.getByRole('button',{name:'Remove To recipient new@example.test'})).toBeTruthy()
})
it('does not mark an unchanged message dirty when tabbing through recipient fields',()=>{
 const confirm=vi.spyOn(window,'confirm').mockReturnValue(false),close=vi.fn()
 render(<QueryClientProvider client={new QueryClient()}><Composer onClose={close} onDone={()=>{}}/></QueryClientProvider>)
 fireEvent.keyDown(input(),{key:'Tab'});fireEvent.blur(input())
 fireEvent.click(screen.getByRole('button',{name:'Close composer'}))
 expect(confirm).not.toHaveBeenCalled();expect(close).toHaveBeenCalledTimes(1)
})
