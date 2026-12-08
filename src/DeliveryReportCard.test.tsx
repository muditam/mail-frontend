// @vitest-environment jsdom
import {afterEach,expect,it} from 'vitest'
import {cleanup,render,screen,within} from '@testing-library/react'
import {DeliveryReportCard} from './DeliveryReportCard'
afterEach(cleanup)

it('names each failed recipient with the reason and server response',()=>{
 render(<DeliveryReportCard report={{originalSubject:'Project update',recipients:[
  {email:'wrong.name@partner.test',action:'failed',status:'5.1.1',serverReply:'550 5.1.1 User unknown',reason:'The address doesn’t exist.',hint:'Check the spelling.'},
  {email:'typo@gmial.test',action:'failed',reason:'The domain doesn’t exist or doesn’t accept email.'},
 ]}}/>)
 const card=screen.getByRole('region',{name:'Delivery report'})
 expect(within(card).getByRole('heading').textContent).toBe('Message not delivered')
 expect(card.textContent).toContain('“Project update” couldn’t be delivered to these 2 recipients')
 expect(within(card).getByText('wrong.name@partner.test')).toBeTruthy()
 expect(within(card).getByText('typo@gmial.test')).toBeTruthy()
 expect(card.textContent).toContain('The address doesn’t exist.')
 expect(card.textContent).toContain('550 5.1.1 User unknown')
})

it('describes a delay without calling it a failure',()=>{
 render(<DeliveryReportCard report={{recipients:[{email:'slow@other.test',action:'delayed',reason:'Temporary problem.'}]}}/>)
 expect(screen.getByRole('heading').textContent).toBe('Delivery delayed')
 expect(screen.getByText('Delayed')).toBeTruthy()
})

it('renders nothing for ordinary messages',()=>{
 const {container}=render(<DeliveryReportCard/>);expect(container.innerHTML).toBe('')
})
