import type { JSX } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { HomeScreen } from '@/screens/app/HomeScreen';
import { ProductsScreen } from '@/screens/app/ProductsScreen';
import { CustomersScreen } from '@/screens/app/CustomersScreen';
import { CategoriesScreen } from '@/screens/app/CategoriesScreen';
import { SuppliersScreen } from '@/screens/app/SuppliersScreen';
import { StockMovementsScreen } from '@/screens/app/StockMovementsScreen';
import { OrdersScreen } from '@/screens/app/OrdersScreen';
import { OrderDetailScreen } from '@/screens/app/OrderDetailScreen';
import { ReportsScreen } from '@/screens/app/ReportsScreen';

import type { AppStackParamList } from './types';

const Stack = createNativeStackNavigator<AppStackParamList>();

export function AppStack(): JSX.Element {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#1e293b' },
        headerTintColor: '#ffffff',
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'ERP Omnichannel' }} />
      <Stack.Screen name="Products" component={ProductsScreen} options={{ title: 'Produtos' }} />
      <Stack.Screen name="Customers" component={CustomersScreen} options={{ title: 'Clientes' }} />
      <Stack.Screen name="Categories" component={CategoriesScreen} options={{ title: 'Categorias' }} />
      <Stack.Screen name="Suppliers" component={SuppliersScreen} options={{ title: 'Fornecedores' }} />
      <Stack.Screen name="StockMovements" component={StockMovementsScreen} options={{ title: 'Movimentações' }} />
      <Stack.Screen name="Orders" component={OrdersScreen} options={{ title: 'Pedidos' }} />
      <Stack.Screen name="OrderDetail" component={OrderDetailScreen} options={{ title: 'Pedido' }} />
      <Stack.Screen name="Reports" component={ReportsScreen} options={{ title: 'Relatórios' }} />
    </Stack.Navigator>
  );
}
