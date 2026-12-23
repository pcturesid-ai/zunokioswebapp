// Titik masuk aplikasi: pasang handler, lalu ikuti status login dari Supabase.
Controller.init();
Model.onAuthChange(session => Controller.onSession(session));
Model.getSession().then(session => Controller.onSession(session));
