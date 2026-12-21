export interface Contact {
  id: number
  nomPrenom: string
  email: string
  telephone: string
  localization: string
}

export type ContactPayload = Omit<Contact, 'id'>
