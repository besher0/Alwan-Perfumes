export type Page = 'dashboard'|'customers'|'purchases'|'newPurchase'|'profile'|'insights';
export type NoteId = 'wood'|'citrus'|'musk'|'oud'|'vanilla'|'jasmine'|'lavender'|'white-flowers'|'amber'|'leather'|'bergamot'|'patchouli'|'saffron'|'cardamom'|'pear'|'tonka'|'sandalwood'|'caramel'|'coconut'|'rose';
export type Note = { id:string; nameAr:string; sortOrder:number };
export type PageResult<T> = {items:T[];total:number;page:number;pageSize:number;totalPages:number};
export type Customer = { id:string; name:string; phone:string; createdAt:string; purchaseCount?:number; averageRating?:number; favoriteNoteIds:string[]; purchases?:Purchase[] };
export type Purchase = { id:string; customerId:string; perfumeName:string; purchasedAt:string; rating:number; primaryNoteId:string; noteIds:string[]; createdAt:string; customer?:{id:string;name:string;phone:string} };
export type CustomerAnalytics = {
  customerId:string; purchaseCount:number; averageRating:number; favoriteNoteIds:string[];
  mostLiked:NoteStat[]; mostPurchased:NoteStat[];
};
export type NoteStat = { noteId:string; name:string; count:number; avgRating:number };
export type DashboardData = { customersCount:number; purchasesCount:number; customersWithFavoritesCount:number; averageRating:number; recentPurchases:Purchase[] };
export type NewPurchaseDto = { customerId:string; perfumeName:string; purchasedAt:string; rating:number; primaryNoteId:string; noteIds:string[]; favoriteNoteIds?:string[] };
