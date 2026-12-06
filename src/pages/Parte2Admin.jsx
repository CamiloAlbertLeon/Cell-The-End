import { useEffect, useState } from 'react';
import {
  actualizarVariante,
  cambiarEstadoPedido,
  crearProducto,
  crearVariante,
  editarProducto,
  listarClientes,
  listarPedidos,
  listarProductos,
  listarVariantes,
} from '../services/parte2Service.js';

export function VistaProductosInventarioA3() {
  const [productos, setProductos] = useState([]);
  const [variantes, setVariantes] = useState([]);
  const [editId, setEditId] = useState(null);
  const [nombre, setNombre] = useState('');
  const [marca, setMarca] = useState('Samsung');
  const [categoria, setCategoria] = useState('celulares');
  const [precioBase, setPrecioBase] = useState(15000);
  const [stockInicial, setStockInicial] = useState(5);
  const [varianteColor, setVarianteColor] = useState('Negro');

  const cargar = async () => {
    const [prods, vars] = await Promise.all([listarProductos(), listarVariantes()]);
    setProductos(prods);
    setVariantes(vars);
  };

  useEffect(() => {
    cargar();
  }, []);

  const limpiarForm = () => {
    setEditId(null);
    setNombre('');
    setMarca('Samsung');
    setCategoria('celulares');
    setPrecioBase(15000);
    setStockInicial(5);
    setVarianteColor('Negro');
  };

  const onGuardarProducto = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) return;

    if (editId) {
      await editarProducto(editId, {
        nombre: nombre.trim(),
        marca: marca.trim(),
        categoria,
      });
    } else {
      const creado = await crearProducto({
        nombre: nombre.trim(),
        marca: marca.trim(),
        categoria,
        descripcion: 'Producto agregado desde inventario A3.',
        especificaciones: {},
        imagenes: ['img/productos/galaxy-s25-negro.webp'],
        vendedorId: null,
        vendedorNombre: null,
      });
      await crearVariante({
        productoId: creado.id,
        nombre: `Estándar · ${varianteColor}`,
        color: varianteColor,
        colorHex: '#1f2230',
        almacenamiento: '128 GB',
        precio: Number(precioBase) || 0,
        stock: Number(stockInicial) || 0,
        sku: `CEL-${creado.id}-01`,
        imagen: 'img/productos/galaxy-s25-negro.webp',
      });
    }

    limpiarForm();
    await cargar();
  };

  const empezarEdicion = (p) => {
    setEditId(p.id);
    setNombre(p.nombre);
    setMarca(p.marca);
    setCategoria(p.categoria);
  };

  const cambiarStock = async (varianteId, valor) => {
    const actualizada = await actualizarVariante(varianteId, { stock: valor });
    setVariantes((prev) => prev.map((v) => (v.id === varianteId ? actualizada : v)));
  };

  return (
    <div className="contenedor pagina">
      <h2>Productos e inventario (A3)</h2>

      <form onSubmit={onGuardarProducto} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
        <input
          type="text"
          placeholder="Nombre del producto"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          required
        />
        <input
          type="text"
          placeholder="Marca"
          value={marca}
          onChange={(e) => setMarca(e.target.value)}
          required
        />
        <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
          <option value="celulares">celulares</option>
          <option value="tablets">tablets</option>
          <option value="accesorios">accesorios</option>
        </select>
        {!editId && (
          <>
            <input
              type="text"
              placeholder="Color variante"
              value={varianteColor}
              onChange={(e) => setVarianteColor(e.target.value)}
            />
            <input
              type="number"
              placeholder="Precio"
              value={precioBase}
              onChange={(e) => setPrecioBase(e.target.value)}
            />
            <input
              type="number"
              min="0"
              placeholder="Stock variante"
              value={stockInicial}
              onChange={(e) => setStockInicial(e.target.value)}
            />
          </>
        )}
        <button type="submit">{editId ? 'Guardar cambios' : 'Crear producto'}</button>
        {editId && (
          <button type="button" onClick={limpiarForm}>
            Cancelar
          </button>
        )}
      </form>

      <div style={{ display: 'grid', gap: 12 }}>
        {productos.map((p) => {
          const varsProd = variantes.filter((v) => String(v.productoId) === String(p.id));
          return (
            <div key={p.id} style={{ border: '1px solid #ddd', borderRadius: 8, padding: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong>{p.nombre}</strong> — {p.marca} ({p.categoria})
                </div>
                <button type="button" onClick={() => empezarEdicion(p)}>
                  Editar
                </button>
              </div>
              <div style={{ marginTop: 8, display: 'grid', gap: 6 }}>
                {varsProd.map((v) => (
                  <div key={v.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span>
                      Variante: <strong>{v.nombre}</strong> (RD$ {Number(v.precio).toLocaleString()})
                    </span>
                    <label>
                      Stock:{' '}
                      <input
                        type="number"
                        min="0"
                        value={v.stock ?? 0}
                        onChange={(e) => cambiarStock(v.id, e.target.value)}
                        style={{ width: 70 }}
                      />
                    </label>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const ESTADOS_PEDIDO = ['pendiente', 'en_proceso', 'completado', 'cancelado'];

export function VistaPedidosA5() {
  const [pedidos, setPedidos] = useState([]);

  useEffect(() => {
    listarPedidos()
      .then(setPedidos)
      .catch(() => setPedidos([]));
  }, []);

  const onCambiarEstado = async (pedidoId, nuevoEstado) => {
    const actualizado = await cambiarEstadoPedido(pedidoId, nuevoEstado);
    setPedidos((prev) => prev.map((p) => (p.id === pedidoId ? actualizado : p)));
  };

  return (
    <div className="contenedor pagina">
      <h2>Pedidos (A5)</h2>
      {pedidos.length === 0 ? (
        <p>No hay pedidos registrados.</p>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {pedidos.map((ped) => (
            <div key={ped.id} style={{ border: '1px solid #ddd', borderRadius: 8, padding: 12 }}>
              <div>
                <strong>Pedido #{ped.id}</strong> — Cliente: {ped.clienteNombre || ped.clienteId} — Total: RD${' '}
                {Number(ped.total || 0).toLocaleString()}
              </div>
              <div style={{ marginTop: 8 }}>
                <label>
                  Estado:{' '}
                  <select value={ped.estado || 'pendiente'} onChange={(e) => onCambiarEstado(ped.id, e.target.value)}>
                    {ESTADOS_PEDIDO.map((est) => (
                      <option key={est} value={est}>
                        {est}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function VistaClientesA10() {
  const [clientes, setClientes] = useState([]);

  useEffect(() => {
    listarClientes()
      .then(setClientes)
      .catch(() => setClientes([]));
  }, []);

  return (
    <div className="contenedor pagina">
      <h2>Clientes (A10)</h2>
      {clientes.length === 0 ? (
        <p>No hay clientes registrados.</p>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {clientes.map((c) => (
            <div key={c.id} style={{ border: '1px solid #ddd', borderRadius: 8, padding: 12 }}>
              <strong>{c.nombre}</strong> — {c.correo}
              <div>
                Tel: {c.telefono || 'N/D'} · Dirección: {c.direccion || 'N/D'}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}