import type { Message } from './types'

export const draftSeedFromMessage = (message: Message) => ({
  draftId: message.id,
  to: message.to.map(address => address.email).join(', '),
  cc: message.cc?.map(address => address.email).join(', ') || '',
  bcc: message.bcc?.map(address => address.email).join(', ') || '',
  subject: message.subject,
  bodyText: message.bodyText,
  attachments: message.attachments,
})

export const sendSuccessNotice = 'Message sent.'

export function createAttachmentQueue(limit = 10) {
  let nextId = 0
  const pending = new Map<number, string>()
  return {
    reserve(files: File[], attachedCount: number) {
      if (attachedCount + pending.size + files.length > limit) return null
      return files.map(file => {
        const id = ++nextId
        pending.set(id, file.name)
        return { id, file }
      })
    },
    finish(id: number) { pending.delete(id) },
    get pendingCount() { return pending.size },
  }
}

export type UploadProgress = Record<number, { name: string; percent: number }>

/** Continue outgoing mail with its original To recipients, wherever the message is viewed. */
export function replyRecipients(message: Message, currentEmail: string): string {
  const own = currentEmail.trim().toLowerCase()
  const fromSelf = message.from.some(address => address.email.trim().toLowerCase() === own)
  const candidates = fromSelf ? message.to : message.from.slice(0, 1)
  const unique = [...new Map(candidates.map(address => [address.email.trim().toLowerCase(), address.email.trim()])).values()]
  const others = unique.filter(email => email.toLowerCase() !== own)
  // Preserve an intentional self-addressed message when it has no other To recipients.
  return (fromSelf && others.length ? others : unique).join(', ')
}
