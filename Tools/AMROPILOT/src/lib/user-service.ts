import { doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db, auth } from './firebase';

/**
 * Get or create user profile
 */
export async function getUserProfile(): Promise<any> {
    const user = auth.currentUser;
    if (!user) {
        throw new Error('User not authenticated');
    }

    const userRef = doc(db, 'users', user.uid);
    const userDoc = await getDoc(userRef);

    if (!userDoc.exists()) {
        // Create new profile with 0 credits
        const newProfile = {
            email: user.email || '',
            fullName: user.displayName || '',
            credits: 0, // NO FREE CREDITS!
            total_credits_purchased: 0,
            created_at: new Date(),
            updated_at: new Date()
        };

        await setDoc(userRef, newProfile);

        console.log('✅ New user profile created with 0 credits');

        return {
            id: user.uid,
            ...newProfile
        };
    }

    return {
        id: userDoc.id,
        ...userDoc.data()
    };
}

/**
 * Create user profile explicitly
 */
export async function createUserProfile(email?: string, fullName?: string): Promise<any> {
    const user = auth.currentUser;
    if (!user) {
        throw new Error('User not authenticated');
    }

    const userProfile = {
        email: email || user.email || '',
        fullName: fullName || user.displayName || '',
        credits: 0, // NO FREE CREDITS!
        total_credits_purchased: 0,
        created_at: new Date(),
        updated_at: new Date()
    };

    await setDoc(doc(db, 'users', user.uid), userProfile);

    return {
        id: user.uid,
        ...userProfile
    };
}

/**
 * Get user's credit usage history
 */
export async function getCreditUsage(): Promise<any[]> {
    const user = auth.currentUser;
    if (!user) {
        throw new Error('User not authenticated');
    }

    const usageQuery = query(
        collection(db, 'creditUsage'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc'),
        limit(50)
    );

    const snapshot = await getDocs(usageQuery);

    return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.() || new Date()
    }));
}

/**
 * Get user's transactions
 */
export async function getTransactions(): Promise<any[]> {
    const user = auth.currentUser;
    if (!user) {
        throw new Error('User not authenticated');
    }

    const transactionsQuery = query(
        collection(db, 'transactions'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc'),
        limit(50)
    );

    const snapshot = await getDocs(transactionsQuery);

    return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate?.() || new Date()
    }));
}

/**
 * Find transaction by Stripe session ID
 */
export async function getTransactionBySession(sessionId: string): Promise<any | null> {
    const user = auth.currentUser;
    if (!user) {
        throw new Error('User not authenticated');
    }

    const transactionQuery = query(
        collection(db, 'transactions'),
        where('userId', '==', user.uid),
        where('sessionId', '==', sessionId),
        limit(1)
    );

    const snapshot = await getDocs(transactionQuery);

    if (snapshot.empty) {
        return null;
    }

    const transactionDoc = snapshot.docs[0];
    return {
        id: transactionDoc.id,
        ...transactionDoc.data(),
        createdAt: transactionDoc.data().createdAt?.toDate?.() || null,
        updatedAt: transactionDoc.data().updatedAt?.toDate?.() || null
    };
}
