export type AuthStackParamList = {
  Login: undefined;
};

export type AppStackParamList = {
  Home: undefined;
  Products: undefined;
  Customers: undefined;
  Categories: undefined;
  Suppliers: undefined;
  StockMovements: undefined;
  Orders: undefined;
  OrderDetail: { orderId: string };
  Reports: undefined;
};
