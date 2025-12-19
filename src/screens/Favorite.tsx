import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList, // AJOUTÉ : pour contenir tous les détails
  ListRenderItem,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

// --- TYPES MIS À JOUR avec les champs de détails ---
interface Recipe {
  _id: string; 
  nom: string;
  tempsPreparationMinutes: number;
  difficulte: string;
  etapes: string[]; 
  typeRecette: string;
  ingredientsManquants: string[]; 
  nutrition: {
    calories: number;
    proteines: number;
    glucides: number;
    lipides: number;
  };
  dateSauvegarde: string;
}

interface ApiResponse {
  message: string;
  data: Recipe[];
}

// L'URL de votre API
const SAVED_RECIPES_API_URL = 'http://192.168.1.128:3000/recette'; 

/**
 * Composant pour afficher les détails complets d'une recette sélectionnée.
 * Il est intégré directement dans l'écran principal.
 */
const RecipeDetailsPanel: React.FC<{ recipe: Recipe }> = ({ recipe }) => {
  return (
    <ScrollView style={detailsStyles.detailsContainer}>
      <Text style={detailsStyles.detailsTitle}>Détails Complets : {recipe.nom}</Text>

      {/* Section des Infos Générales */}
      <View style={detailsStyles.infoBox}>
        <Text style={detailsStyles.infoText}>⏱️ Préparation : {recipe.tempsPreparationMinutes} minutes</Text>
        <Text style={detailsStyles.infoText}>⚙️ Difficulté : {recipe.difficulte}</Text>
        <Text style={detailsStyles.infoText}>🏷️ Type : {recipe.typeRecette}</Text>
      </View>

      {/* Section Nutrition */}
      <Text style={detailsStyles.sectionTitle}>Valeurs Nutritionnelles</Text>
      <View style={detailsStyles.nutritionContainer}>
        <Text style={detailsStyles.nutritionItem}>Calories: <Text style={detailsStyles.nutritionValue}>{recipe.nutrition.calories}</Text></Text>
        <Text style={detailsStyles.nutritionItem}>Protéines: <Text style={detailsStyles.nutritionValue}>{recipe.nutrition.proteines}g</Text></Text>
        <Text style={detailsStyles.nutritionItem}>Glucides: <Text style={detailsStyles.nutritionValue}>{recipe.nutrition.glucides}g</Text></Text>
        <Text style={detailsStyles.nutritionItem}>Lipides: <Text style={detailsStyles.nutritionValue}>{recipe.nutrition.lipides}g</Text></Text>
      </View>

      {/* Section Étapes */}
      <Text style={detailsStyles.sectionTitle}>Étapes de Préparation</Text>
      <View style={detailsStyles.stepsContainer}>
        {recipe.etapes.map((etape, index) => (
          <View key={index} style={detailsStyles.stepItem}>
            <Text style={detailsStyles.stepNumber}><Text style={{fontWeight: 'bold'}}>{index + 1}.</Text></Text>
            <Text style={detailsStyles.stepText}>{etape}</Text>
          </View>
        ))}
      </View>

      {/* Ingrédients Manquants */}
      {recipe.ingredientsManquants.length > 0 && (
          <>
              <Text style={detailsStyles.sectionTitle}>⚠️ Ingrédients Manquants</Text>
              <View style={detailsStyles.listContainer}>
                  {recipe.ingredientsManquants.map((ing, index) => (
                      <Text key={index} style={detailsStyles.listItem}>- {ing}</Text>
                  ))}
              </View>
          </>
      )}

      <View style={{ height: 30 }} />
    </ScrollView>
  );
};


/**
 * Composant de l'écran principal des recettes sauvegardées
 */
const SavedRecipesScreen: React.FC = () => {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // NOUVEL ÉTAT : Pour stocker la recette actuellement sélectionnée pour affichage
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);

  // ... (fetchSavedRecipes reste identique) ...
  const fetchSavedRecipes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(SAVED_RECIPES_API_URL);

      if (!response.ok) {
        throw new Error(`Erreur HTTP: ${response.status} - ${response.statusText}`);
      }

      const result: ApiResponse = await response.json();

      setRecipes(result.data);

      // Si la liste des recettes est mise à jour, désélectionner l'ancienne recette
      if (result.data.length > 0) {
        setSelectedRecipe(null);
      }

    } catch (err) {
      console.error("Erreur de récupération des recettes:", err);
      setError(`Impossible de charger les recettes. (${(err as Error).message})`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSavedRecipes();
  }, [fetchSavedRecipes]);


  // Fonction de rendu pour chaque recette
  const renderRecipeItem: ListRenderItem<Recipe> = ({ item }) => {
    // Vérifie si cet élément est l'élément actuellement sélectionné
    const isSelected = selectedRecipe?._id === item._id;

    return (
      <TouchableOpacity 
        style={[styles.itemContainer, isSelected && styles.selectedItem]} 
        // 🔄 LOGIQUE CLÉ : Sélectionner/Désélectionner la recette au clic
        onPress={() => setSelectedRecipe(isSelected ? null : item)}
      >
        <View style={styles.textContainer}>
          <Text style={styles.titleText}>{item.nom}</Text>

          <View style={styles.detailsRow}>
            <Text style={styles.detailText}>
              ⏱️ {item.tempsPreparationMinutes} min
            </Text>
            <Text style={styles.detailText}>
              • ⚙️ {item.difficulte}
            </Text>
            {isSelected && <Text style={styles.typeText}> • Type: {item.typeRecette}</Text>}
          </View>
        </View>

        {/* Afficher une flèche vers le bas ou le haut pour indiquer l'ouverture/fermeture */}
        <View style={styles.favoriteIcon}>
          <Text style={{ fontSize: 20 }}>{isSelected ? '🔼' : '🔽'}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  // ... (Affichage des états de chargement/erreur/vide) ...

  if (loading && recipes.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Chargement de vos recettes...</Text>
      </View>
    );
  }

  if (error && recipes.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>❌ Erreur de chargement des données:</Text>
        <Text style={styles.errorTextDetail}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchSavedRecipes}>
          <Text style={styles.retryButtonText}>Réessayer</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const renderEmptyList = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyText}>Pas de recettes sauvegardées.</Text>
      <Text style={styles.emptyText}>Utilisez l'icône de cœur pour ajouter des favoris !</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>📚 Mes Recettes Sauvegardées</Text>

      {/* 1. La FlatList prend 40% de la hauteur */}
      <View style={styles.listSection}>
        <FlatList
          data={recipes}
          keyExtractor={(item) => item._id} 
          renderItem={renderRecipeItem}
          ListEmptyComponent={renderEmptyList}
          onRefresh={fetchSavedRecipes}
          refreshing={loading} 
          contentContainerStyle={recipes.length === 0 ? styles.flatListContent : undefined}
        />
      </View>

      {/* 2. Affichage des détails de la recette sélectionnée */}
      {selectedRecipe ? (
        <View style={styles.detailsSection}>
          <RecipeDetailsPanel recipe={selectedRecipe} />
        </View>
      ) : (
        <View style={styles.detailsPlaceholder}>
          <Text style={styles.placeholderText}>Sélectionnez une recette dans la liste ci-dessus pour voir tous les détails.</Text>
        </View>
      )}

    </View>
  );
};

// --- Styles pour l'écran principal ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9f9f9',
    paddingTop: Platform.OS === 'android' ? 10 : 0, 
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    marginVertical: 15,
    color: '#333',
    textAlign: 'center',
  },
  listSection: {
    // La liste occupe 40% de l'espace pour laisser de la place aux détails
    height: '40%', 
  },
  detailsSection: {
    flex: 1, // Le panneau de détails prend le reste de l'espace (60%)
    borderTopWidth: 1,
    borderTopColor: '#ccc',
  },
  detailsPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#ccc',
  },
  placeholderText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
  },
  // ... (Styles pour le chargement, l'erreur, et la liste vide restent les mêmes)
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, fontSize: 16, color: '#666' },
  errorText: { fontSize: 18, fontWeight: 'bold', color: '#D32F2F', marginBottom: 5 },
  errorTextDetail: { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 20 },
  retryButton: { backgroundColor: '#007AFF', paddingVertical: 10, paddingHorizontal: 15, borderRadius: 8 },
  retryButtonText: { color: '#fff', fontWeight: 'bold' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  emptyText: { fontSize: 18, color: '#999', textAlign: 'center', marginTop: 20 },

  // Styles pour les éléments de la FlatList
  itemContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 15,
    marginHorizontal: 10,
    marginVertical: 4, // Marge réduite pour en afficher plus
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  selectedItem: {
    backgroundColor: '#D6EAF8', // Couleur pour l'élément sélectionné
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  textContainer: {
    flex: 1,
  },
  titleText: {
    fontSize: 16, // Taille réduite
    fontWeight: '700',
    color: '#333',
    marginBottom: 2,
  },
  detailsRow: {
    flexDirection: 'row',
    marginTop: 3,
  },
  detailText: {
    fontSize: 12, // Taille réduite
    color: '#555',
    marginRight: 10,
  },
  typeText: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '600',
  },
  favoriteIcon: {
    padding: 5,
  },
  flatListContent: {
    flexGrow: 1,
  },
});

// --- Styles pour le panneau de détails (RecipeDetailsPanel) ---
const detailsStyles = StyleSheet.create({
  detailsContainer: {
    flex: 1,
    padding: 15,
    backgroundColor: '#fefefe',
  },
  detailsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 10,
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#444',
    marginTop: 15,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 3,
  },
  infoBox: {
    backgroundColor: '#E6F0FF',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  infoText: {
    fontSize: 14,
    color: '#004085',
    marginVertical: 2,
  },
  nutritionContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    padding: 5,
    backgroundColor: '#fff',
    borderRadius: 8,
  },
  nutritionItem: {
    width: '48%',
    fontSize: 13,
    color: '#555',
    marginVertical: 3,
  },
  nutritionValue: {
    fontWeight: 'bold',
    color: '#333',
  },
  stepsContainer: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 10,
  },
  stepItem: {
    flexDirection: 'row',
    marginBottom: 8,
    alignItems: 'flex-start',
  },
  stepNumber: {
    fontSize: 14,
    marginRight: 8,
    color: '#007AFF',
    alignSelf: 'flex-start',
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  listContainer: {
    backgroundColor: '#FFFBE6',
    padding: 10,
    borderRadius: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#FFC107',
  },
  listItem: {
    fontSize: 13,
    color: '#856404',
    marginVertical: 2,
  },
});

export default SavedRecipesScreen;
