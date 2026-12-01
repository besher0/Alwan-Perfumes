export type Page = 'dashboard'|'customers'|'purchases'|'newPurchase'|'profile'|'insights'|'whatsapp';
export type NoteId = 'wood'|'citrus'|'musk'|'oud'|'vanilla'|'jasmine'|'lavender'|'white-flowers'|'amber'|'leather'|'bergamot'|'patchouli'|'saffron'|'cardamom'|'pear'|'tonka'|'sandalwood'|'caramel'|'coconut'|'rose'|'frankincense'|'incense'|'vetiver'|'tobacco'|'green-apple'|'cinnamon'|'spices'|'moss'|'cashmere'|'orange'|'white-musk'|'cedarwood'|'aquatic'|'bitter-almond'|'cherry'|'coffee'|'black-tea'|'sage'|'fruity';
export type Note = { id:string; nameAr:string; sortOrder:number };
export type PageResult<T> = {items:T[];total:number;page:number;pageSize:number;totalPages:number};
export type Customer = { id:string; name:string; phone:string; privateNote?:string; operationCount?:number; createdAt:string; purchaseCount?:number; averageRating?:number; favoriteNoteIds:string[]; purchases?:Purchase[] };
export type Purchase = { id:string; operationId?:string; customerId:string; perfumeName:string; purchasedAt:string; rating:number; primaryNoteId:string; noteIds:string[]; createdAt:string; customer?:{id:string;name:string;phone:string} };
export type CustomerAnalytics = {
  customerId:string; operationCount?:number; purchaseCount:number; averageRating:number; favoriteNoteIds:string[];
  mostLiked:NoteStat[]; mostPurchased:NoteStat[];
};
export type NoteStat = { noteId:string; name:string; count:number; avgRating:number };
export type DashboardData = { customersCount:number; operationCount?:number; purchasesCount:number; customersWithFavoritesCount:number; averageRating:number; recentPurchases:Purchase[] };
export type NewPurchaseDto = { customerId:string; perfumeName:string; purchasedAt:string; rating:number; primaryNoteId:string; noteIds:string[]; favoriteNoteIds?:string[] };

export type PurchaseItemInput = {perfumeName:string; rating:number; primaryNoteId:string; noteIds:string[]};
export type NewPurchaseBatchDto = {customerId:string;operationId:string;purchasedAt:string;items:PurchaseItemInput[];favoriteNoteIds?:string[]};
export type ShareReport = {customerName:string;operationCount:number;perfumeCount:number;averageRating:number;purchases:{operationId:string;perfumeName:string;purchasedAt:string;rating:number;primaryNote:string;notes:string[]}[];favorites:string[];mostLiked:NoteStat[];mostPurchased:NoteStat[]};
export type CustomerShare = {phone:string;message:string;report?:ShareReport};

export type ArchivedCustomer={id:string;name:string;phone:string;deletedAt:string;purchaseCount:number};
export type CustomerResolution={archivedId:string;deletedAt:string;action:'restore'|'replace'};
export type EditPurchaseOperation={revision:string;purchasedAt:string;items:(PurchaseItemInput&{id?:string})[]};
