import { Routes, Route, Outlet, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import Home from './pages/Home';
import IngredientsPage from './features/ingredients/pages/IngredientsPage';
import IngredientDetailsPage from './features/ingredients/pages/IngredientDetailsPage';
import RecipePage from './features/recipes/pages/RecipePage';
import RecipeDetailsPage from './features/recipes/pages/RecipeDetailsPage';
import LoginPage from './features/users/pages/LoginPage';
import RequireAuth from './features/users/components/RequireAuth';
import RegisterPage from './features/users/pages/RegistrationPage';
import OverviewPage from './pages/OverviewPage';
import AccountPage from './pages/AccountPage';
import StoresPage from './features/products/pages/StoresPage';
import { IngredientsProvider } from './features/ingredients/IngredientProvider';
import { RecipeProvider } from './features/recipes/RecipeProvider';
import { ProductProvider } from './features/products/ProductProvider';
import Container from './components/Container';

export default function App() {
  const isLandingPage = useLocation().pathname === '/';

  return (
    <div className="min-h-screen bg-background text-text flex flex-col font-sans">
      <Header />
      {/* Dynamic Page Routes */}
      <Container
        className="flex flex-1 flex-col"
        style={
          isLandingPage
            ? { maxWidth: 'none', paddingLeft: 0, paddingRight: 0 }
            : undefined
        }
      >
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<Home />} />
          <Route
            path="/dashboard"
            element={
              <RequireAuth>
                <IngredientsProvider>
                  <RecipeProvider>
                    <ProductProvider>
                      <OverviewPage />
                    </ProductProvider>
                  </RecipeProvider>
                </IngredientsProvider>
              </RequireAuth>
            }
          />
          <Route
            path="/account"
            element={
              <RequireAuth>
                <AccountPage />
              </RequireAuth>
            }
          />
          <Route
            path="/stores"
            element={
              <RequireAuth>
                <StoresPage />
              </RequireAuth>
            }
          />
          <Route
            path="/ingredients"
            element={
              <RequireAuth>
                <IngredientsProvider>
                  <RecipeProvider>
                    <ProductProvider>
                      <Outlet />
                    </ProductProvider>
                  </RecipeProvider>
                </IngredientsProvider>
              </RequireAuth>
            }
          >
            <Route index element={<IngredientsPage />} />
            <Route path=":ingredientId" element={<IngredientDetailsPage />} />
          </Route>
          <Route
            path="/recipes"
            element={
              <RequireAuth>
                <IngredientsProvider>
                  <RecipeProvider>
                    <Outlet />
                  </RecipeProvider>
                </IngredientsProvider>
              </RequireAuth>
            }
          >
            <Route index element={<RecipePage />} />
            <Route path=":recipeId" element={<RecipeDetailsPage />} />
          </Route>
        </Routes>
      </Container>
      <Footer />
    </div>
  );
}
