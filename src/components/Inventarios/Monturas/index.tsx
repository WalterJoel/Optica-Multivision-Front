"use client";

import React, { useState, useRef, useEffect } from "react";
import { Search, Glasses, Trash2 } from "lucide-react";
import { useSearchEyeglass } from "@/hooks/products/eyeglasses/useSearchEyeglass";
import { IEyeglass, IReporteInventarioPayload } from "@/types/products";
import { StatusModal, LoadingModal } from "@/components/Common/modal";
import { updateStockProductosService } from "@/services/products/stock";
import { STATUS_MODAL, TipoProducto } from "@/commons/constants";
import { BaseButton } from "@/components/Common/Buttons";
import { useSessionUser } from "@/hooks/session";

import { BaseButtonIcon } from "@/components/Common/Buttons/BaseButtonIcon";
import { useReporteInventario } from "@/hooks/products/stock/useReporteInventario";

const getProductoId = (item: IEyeglass) =>
  item.productoId ?? item.producto?.id ?? item.id;

export default function InventarioMonturas() {
  const [busqueda, setBusqueda] = useState("");
  const [lote, setLote] = useState<IEyeglass[]>([]);
  const [boxItem, setBoxItem] = useState<IEyeglass | null>(null);
  const [contador, setContador] = useState(0);

  const [typeModal, setTypeModal] = useState<string>("");
  const [openModal, setOpenModal] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [idGuardando, setIdGuardando] = useState<string | null>(null);

  const [dictStocks, setDictStocks] = useState<{ [key: string]: string }>({});

  const inputRef = useRef<HTMLInputElement>(null);
  const conteoRef = useRef<HTMLInputElement>(null);

  // Hooks
  const { sedeId } = useSessionUser();
  const {
    eyeglasses: opciones,
    showList,
    searchEyeglass,
  } = useSearchEyeglass();
  const { descargarExcel } = useReporteInventario();
  const guardando = idGuardando !== null;

  // Solo hay 1 fila: al escanear/seleccionar, el foco va al CONTEO
  useEffect(() => {
    if (boxItem && lote.length === 1) {
      conteoRef.current?.focus();
    }
  }, [boxItem, lote]);

  const procesarProductoEncontrado = (data: IEyeglass) => {
    const stockId = String(getProductoId(data));

    const mismoProducto =
      lote.length === 1 && String(getProductoId(lote[0])) === stockId;

    if (mismoProducto) {
      setDictStocks((prev) => ({
        ...prev,
        [stockId]: String(Number(prev[stockId] || 0) + 1),
      }));
    } else {
      setLote([data]);
      setDictStocks({ [stockId]: "1" });
    }

    setBoxItem(data);
    setContador((c) => c + 1);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setBusqueda(value);
    searchEyeglass(value);
  };

  const handleSelectOption = (opt: IEyeglass) => {
    procesarProductoEncontrado(opt);
    searchEyeglass("");
    setBusqueda("");
  };

  const updateManual = (stockId: string, valor: string) => {
    setDictStocks((prev) => ({ ...prev, [stockId]: valor }));
  };

  // Eliminar fila
  const eliminarFila = (stockId: string) => {
    setLote((prev) =>
      prev.filter((item) => String(getProductoId(item)) !== stockId),
    );

    setDictStocks((prev) => {
      const nuevo = { ...prev };
      delete nuevo[stockId];
      return nuevo;
    });

    setContador((prev) => Math.max(0, prev - 1));

    if (boxItem && String(getProductoId(boxItem)) === stockId) {
      setBoxItem(null);
    }
  };

  // Guardar el conteo de una fila (Enter en CONTEO)
  const guardarFila = async (item: IEyeglass) => {
    const stockId = String(getProductoId(item));
    const raw = dictStocks[stockId];
    const cantidad = Number(raw);

    if (!raw || !Number.isInteger(cantidad) || cantidad < 0) {
      setTypeModal(STATUS_MODAL.ERROR_MODAL);
      setStatusMessage("Ingresa un conteo válido (entero mayor o igual a 0)");
      setOpenModal(true);
      return;
    }

    setIdGuardando(stockId);
    try {
      await updateStockProductosService({
        items: [{ productoId: getProductoId(item), cantidad }],
      });
      eliminarFila(stockId);
      setTypeModal(STATUS_MODAL.SUCCESS_MODAL);
      setStatusMessage("Producto actualizado correctamente");
      setOpenModal(true);
    } catch (err: any) {
      const backendMessage = err.response?.data?.message;
      setTypeModal(STATUS_MODAL.ERROR_MODAL);
      setStatusMessage(
        backendMessage
          ? "Error al actualizar producto: " + backendMessage
          : "Error al actualizar producto",
      );
      setOpenModal(true);
    } finally {
      setIdGuardando(null);
    }
  };

  // Reporte de inventario
  const descargarReporteExcel = async () => {
    const payload: IReporteInventarioPayload = {
      idSede: sedeId,
      tipoProducto: TipoProducto.MONTURA,
    };
    await descargarExcel(payload);
  };

  return (
    <>
      <section className="overflow-hidden pt-[200px] pb-20 bg-beige min-h-screen">
        <div className="max-w-[1700px] w-full mx-auto px-4 sm:px-8 xl:px-10">
          <div className="sticky top-0 z-40 bg-beige pb-4">
            <header className="bg-white p-4 rounded-2xl border border-blue-light-4 shadow-sm flex items-center gap-6">
              <div className="flex items-center gap-3 pr-5 border-r border-slate-100 min-w-[240px] shrink-0">
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center text-white font-black text-xl shadow-md transition-colors ${guardando ? "bg-orange-400 animate-pulse" : "bg-blue"}`}
                >
                  {contador}
                </div>
                <div className="flex flex-col justify-center">
                  <h1 className="text-[9px] font-black text-blue uppercase tracking-widest leading-none mb-1">
                    Inventario
                  </h1>
                  <span className="text-slate-900 text-xl font-black tracking-tighter leading-none uppercase">
                    <span className="text-blue">Monturas</span>
                  </span>
                </div>
              </div>

              <div className="flex-1 relative">
                <Search
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  size={20}
                />
                <input
                  ref={inputRef}
                  autoFocus
                  type="text"
                  value={busqueda}
                  onChange={handleInputChange}
                  placeholder="Buscar por nombre, código, marca, etc..."
                  className="w-full py-4 pl-12 pr-4 rounded-xl border border-slate-100 bg-slate-50 text-blue font-bold text-lg focus:border-blue focus:bg-white transition-all outline-none"
                />
                {/* Listado de autocompletado */}
                {showList && opciones && opciones.length > 0 && (
                  <ul className="absolute left-0 right-0 top-[calc(100%+8px)] bg-white rounded-xl shadow-lg border border-slate-100 max-h-96 overflow-y-auto z-[60]">
                    {opciones.map((opt) => (
                      <li
                        key={opt.id}
                        onClick={() => handleSelectOption(opt)}
                        className="px-4 py-2.5 hover:bg-slate-50 cursor-pointer border-b border-slate-50 last:border-0 flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {/* Miniatura de la Montura */}
                          <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200/80 flex items-center justify-center overflow-hidden shrink-0 relative">
                            <Glasses
                              size={20}
                              strokeWidth={2}
                              className="text-slate-400"
                            />
                            {opt.imagenUrl && (
                              <img
                                src={opt.imagenUrl}
                                alt={opt.marca}
                                className="absolute inset-0 w-full h-full object-cover bg-white"
                              />
                            )}
                          </div>
                          <div className="flex flex-col min-w-0 gap-0.5">
                            <span className="font-bold text-dark text-sm leading-tight truncate">
                              {opt.marca}
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                              <span className="font-mono font-bold text-slate-500">
                                Cód: {opt.codigo}
                              </span>
                              <span className="font-mono font-bold text-slate-500">
                                Cod. montura: {opt.codigoMontura}
                              </span>
                              <span className="font-bold text-blue bg-blue/10 px-1.5 py-0.5 rounded">
                                {opt.material}
                              </span>
                            </div>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-blue bg-blue/10 px-2 py-1 rounded-lg shrink-0">
                          Stock en Sede: {opt.producto?.cantidad || 0}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <BaseButton fullWidth={false} onClick={descargarReporteExcel}>
                Reporte
              </BaseButton>
            </header>
          </div>

          {/* TABLA (solo 1 fila) */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr className="text-[10px] font-black text-blue uppercase tracking-widest">
                  <th className="py-4 px-6 w-12 text-center">#</th>
                  <th className="py-4 px-6">MONTURA / MODELO</th>
                  <th className="py-4 px-6 text-center">ID MONTURA</th>
                  <th className="py-4 px-6 text-center">STOCK INICIAL</th>
                  <th className="py-4 px-6 text-center">STOCK ACTUAL</th>
                  <th className="py-4 px-6 text-center">CONTEO</th>
                  <th className="py-4 px-3 text-center w-12">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {lote.map((item, i) => {
                  const stockId = String(getProductoId(item));
                  const isSelected =
                    boxItem !== null &&
                    getProductoId(item) === getProductoId(boxItem);
                  return (
                    <tr
                      key={stockId}
                      className={`transition-colors ${isSelected ? "bg-blue-light-6" : "hover:bg-slate-50"}`}
                    >
                      {/* N° correlativo */}
                      <td className="py-3 px-6 text-[10px] font-bold text-slate-300 text-center">
                        {i + 1}
                      </td>

                      {/* Montura / Modelo */}
                      <td className="py-3 px-6">
                        <p
                          className={`font-bold text-sm uppercase ${isSelected ? "text-blue" : "text-slate-800"}`}
                        >
                          {item.marca} {item.codigo}
                        </p>
                      </td>

                      {/* ID montura */}
                      <td className="py-3 px-6 text-center">
                        <span className="font-mono text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded inline-block whitespace-nowrap">
                          {item.monturaId}
                        </span>
                      </td>

                      {/* Stock inicial */}
                      <td className="py-3 px-6 text-center text-sm font-bold text-blue">
                        {item.producto?.stockAntesInventario}
                      </td>

                      {/* Stock actual */}
                      <td className="py-3 px-6 text-center text-sm font-bold text-slate-500">
                        {item.producto?.cantidad}
                      </td>

                      {/* Conteo */}
                      <td className="py-3 px-6 text-center">
                        <input
                          ref={conteoRef}
                          type="text"
                          value={dictStocks[stockId] || ""}
                          onChange={(e) => updateManual(stockId, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              guardarFila(item);
                            }
                          }}
                          disabled={idGuardando === stockId}
                          className={`w-12 py-1.5 border-2 rounded-lg text-center font-black text-sm ${isSelected ? "border-blue text-blue bg-white" : "border-slate-100 text-slate-400 bg-slate-50"} ${idGuardando === stockId ? "opacity-50" : ""}`}
                        />
                      </td>
                      {/* Accion eliminar */}
                      <td className="py-3 px-3 text-center">
                        <BaseButtonIcon
                          type="button"
                          variant="danger"
                          onClick={() => eliminarFila(stockId)}
                        >
                          <Trash2 size={16} />
                        </BaseButtonIcon>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

      </section>
      <LoadingModal isOpen={guardando} />

      <StatusModal
        isOpen={openModal}
        type={typeModal}
        message={statusMessage}
        onClose={() => {
          setOpenModal(false);
          inputRef.current?.focus();
        }}
      />

    </>
  );
}
