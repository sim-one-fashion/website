import { createClient } from '@supabase/supabase-js';
import { projectUrl, publishableKey } from './project';

export const publicDb = createClient(projectUrl, publishableKey, {auth:{persistSession:false, autoRefreshToken:false, detectSessionInUrl:false}});
export const sections = {
  home: ['Menswear, made in Jos.', 'Ready-to-wear and custom clothing, garment production for brands, and practical fashion training.'],
  'custom-clothing': ['Made to your measurements.', 'Choose a design or bring a reference. We discuss fabric, take your measurements and confirm a quotation before cutting. Your garment is sewn, finished and checked before dispatch.'],
  'bulk-production': ['A production partner for your label.', 'We produce kaftans, senator sets and other native menswear for clothing brands. Share your designs, quantities, sizes, fabric requirements, destination and target date for a quotation.'],
  academy: ['Learn on the workshop floor.', 'Training for aspiring designers and practising tailors. Study pattern drafting, cutting, industrial sewing and finishing alongside pricing, customer service and running a fashion business.'],
  '48-hour-production': ['48-hour production', 'Selected kaftans and native wear qualify. The production window starts after payment confirmation and receipt of measurements. Sundays are excluded. Shipping time is separate. Confirm eligibility before ordering.'],
  about: ['From Jos, Plateau State.', 'Founded by Shafiu Mashood, SIM One Fashion makes men’s clothing for individuals and fashion brands. From the first measurements to the final press, our work centres on comfort, fit and reliable production. We serve customers in Nigeria and internationally.'],
};
export const categories = ['Kaftans','Senator Wear','Agbada / Babanriga','Suits','Danshiki','Caps and Accessories','Ready-to-Wear'];
export const links = [['Collection','/shop'],['Custom clothing','/custom-clothing'],['For brands','/bulk-production'],['Academy','/academy'],['Journal','/blog']];
export function media(path:string){if(path.startsWith('draft:journal/'))return '/api/journal-cover/'+encodeURIComponent(path.slice('draft:journal/'.length));return path.startsWith('/studio/')?path:publicDb.storage.from('public-media').getPublicUrl(path).data.publicUrl}
export function money(kobo:number|null){return kobo==null?'Price on enquiry':new Intl.NumberFormat('en-NG',{style:'currency',currency:'NGN',maximumFractionDigits:2}).format(kobo/100)}
