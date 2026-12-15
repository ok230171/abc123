import trashData from './data/trash.json';
import itemData from './data/item.json';

export type TrashCategory = 'burnable' | 'unburnable' | 'resource' | 'plastic' | 'bulky' | 'danger' | 'appliance';

export interface TrashData {
    id: string;
    name: string;
    category: TrashCategory;
    imageKey: string;
    trashcanId: number;
    hint?: string;
    iconKey?: string;
}

export const TRASH_LIST: TrashData[] = trashData as TrashData[];

export interface ItemData {
    id: string;
    name: string;
    type: 'material' | 'product';
    imageKey?: string;
}

export const ITEM_LIST: ItemData[] = itemData as ItemData[];
