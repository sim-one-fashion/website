import { createClient } from '@supabase/supabase-js';
import { projectUrl, publishableKey } from './project';

export const publicDb = createClient(projectUrl, publishableKey, {auth:{persistSession:false, autoRefreshToken:false, detectSessionInUrl:false}});
export const sections = {
  home: ['Nigerian menswear made to measure', 'Shop kaftans, agbada, danshiki and suits. Order a ready-to-wear piece or have one made to your measurements.'],
  'custom-clothing': ['Made to your measurements.', 'Order kaftans, agbada, senator wear and suits made to measure. Visit our Jos studio for a fitting or send your measurements and delivery destination remotely.'],
  'bulk-production': ['A production partner for your label.', 'We sew in bulk for fashion labels and customers ordering 10 pieces or more. Choose your designs and bring your own fabric or ask us to source it.'],
  academy: ['Learn on the workshop floor.', 'Training for aspiring designers and practising tailors. Study pattern drafting, cutting, industrial sewing and finishing alongside pricing, customer service and running a fashion business.'],
  '48-hour-production': ['48-hour production', 'Selected kaftans and native wear qualify. The production window starts after payment confirmation and receipt of measurements. Sundays are excluded. Shipping time is separate. Confirm eligibility before ordering.'],
  about: ['About SIM One Fashion', 'We make Nigerian menswear that fits well and feels comfortable, from ready-to-wear pieces to garments cut to your measurements.'],
};
export const categories = ['Kaftans','Senator Wear','Agbada / Babanriga','Suits','Danshiki','Jalabia','Caps and Accessories','Ready-to-Wear'];
export const links = [['Home','/'],['Collection','/shop'],['About Us','/about'],['Custom clothing','/custom-clothing'],['Bulk production','/bulk-production'],['Academy','/academy'],['Blog','/blog'],['Contact','/contact']];
export function media(path:string){if(path.startsWith('draft:journal/'))return '/api/journal-cover/'+encodeURIComponent(path.slice('draft:journal/'.length));return path.startsWith('/studio/')?path:publicDb.storage.from('public-media').getPublicUrl(path).data.publicUrl}
export function money(kobo:number|null){return kobo==null?'Price on enquiry':new Intl.NumberFormat('en-NG',{style:'currency',currency:'NGN',minimumFractionDigits:kobo % 100 ? 2 : 0,maximumFractionDigits:2}).format(kobo/100)}
