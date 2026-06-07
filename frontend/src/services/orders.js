import api from "./api";

export async function getOrders() {
  const response = await api.get("/orders");
  return response.data;
}

export async function createOrder(order) {
  const response = await api.post("/orders", order);
  return response.data;
}

export async function deleteOrder(orderId) {
  await api.delete(`/orders/${orderId}`);
}
