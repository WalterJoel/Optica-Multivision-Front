import { PRODUCTOS, ClasificacionMonturas } from "@/commons/constants";

export interface IEyeglass {
  id: number;
  monturaId?: number;
  sedeId: number;
  productoId: number;
  precioVenta: number;
  precioCompra: number;
  marca: string;
  codigo: string;
  codigoMontura: string;
  material: string;
  talla: string;
  color: string;
  formaFacial: string;
  sexo: string;
  imagenUrl?: string;
  cantidad: number;
  createdAt?: string;
  clasificacion: ClasificacionMonturas;
  producto?: {
    id: number;
    nombre: string;
    ubicacion?: string;
    cantidad: number;
    stockAntesInventario?: number;
    tipo: string;
    activo: boolean;
    createdAt?: string;
  };
}

export type ICreateEyeglass = Omit<
  IEyeglass, "id" | "monturaId" | "productoId" | "createdAt" | "producto"
>;

export type IUpdateEyeglass = Partial<ICreateEyeglass> & { productoId?: number; activo?: boolean };
