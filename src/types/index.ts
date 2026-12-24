export interface CuttingItem {
  serialNo: number;
  partName: string;
  width: number;
  height: number;
  quantity: number;
  thickness: string;
  additional?: string;
}

export interface CuttingList {
  id: string;
  section_number: string;
  items: CuttingItem[];
  created_at?: string;
}

export interface Drawing {
  id: string;
  project_id: string;
  url: string;
  created_at: string;
}

export interface Company {
  id: string;
  name: string;
  logo?: string;
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  status: 'draft' | 'in_progress' | 'completed';
}