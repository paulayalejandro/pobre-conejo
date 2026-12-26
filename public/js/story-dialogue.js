/* Última recogida. Cada réplica cabe en una pulsación. */
const PCStoryDialogue = {
  intro: [
    ['Conejo', '¿Vigilar la cesta de semillas doradas? Hecho.'],
    ['Conejo', 'Descanso un ojo y luego el otro.'],
    ['Barón Topo', 'Ronca hasta por las orejas.'],
    ['Nuez', '¡El Barón Topo se lleva la cesta!'],
    ['Barón Topo', 'Vaya. Testigos. Una burbuja para cada uno.']
  ],
  opening: [
    ['Conejo', 'Me he dormido. ¿Qué llevo en la frente?'],
    ['Remigia', 'Un aviso de entrega.'],
    ['Conejo', '¿«Destinatario ausente»? Si estaba aquí.'],
    ['Remigia', 'Te he pedido la firma tres veces.'],
    ['Conejo', '¿Y los pequeños?'],
    ['Remigia', 'En burbujas. Te acompaño. Vete tirando.']
  ],
  boss: [
    ['Cascarroca', 'Estoy de baja. No puedo levantar peso.'],
    ['Conejo', '¿Y ese casco?'],
    ['Cascarroca', 'Lo lleva la grúa.'],
    ['Conejo', 'Necesito la carta que tienes ahí arriba.'],
    ['Cascarroca', 'Pues cava. A ver si llegas.']
  ],
  defeat: [
    ['Cascarroca', 'Has llegado.'],
    ['Conejo', '¿Te quito la carta?'],
    ['Cascarroca', 'Por favor. Me pesa desde el lunes.']
  ],
  closing: [
    ['Remigia', 'El sobre es de la Fábrica. Va dirigido al Barón.'],
    ['Conejo', '«Urgente. Entregar antes del amanecer».'],
    ['Remigia', 'Ah, pues vamos bien.'],
    ['Conejo', 'Es de hace tres años.'],
    ['Remigia', 'No especifica qué amanecer.']
  ],
  bonus: [
    ['Remigia', 'Nueve semillas y una carta para ti. Certificada.'],
    ['Conejo', 'Esta letra es mía.'],
    ['Conejo', '«Si en cinco minutos sigo dormido, despiértame».'],
    ['Remigia', 'Dale la vuelta.'],
    ['Conejo', '«Si no contesto, insiste».']
  ],
  rescues: {
    '1-1': [
      ['Nuez', 'Según mis notas, te dormiste el martes.'],
      ['Conejo', 'Pero si hoy es martes.'],
      ['Nuez', 'Otro.']
    ],
    '1-2': [
      ['Pipa', 'Ya sé qué falla en el ascensor.'],
      ['Conejo', 'Era una rama.'],
      ['Pipa', 'Eso también lo he apuntado.']
    ],
    '1-3': [
      ['Brote', 'Tú eres el de arriba.'],
      ['Conejo', '¿Me has oído saltar?'],
      ['Brote', 'La lámpara del salón ahora está en la cocina.']
    ],
    '1-4': [
      ['Miga', 'En la caja del acuario ponía «Este lado arriba».'],
      ['Conejo', 'Pesaba mucho. He girado la pegatina.'],
      ['Miga', 'Pues avisa al pez.']
    ],
    '1-5': [
      ['Baya', 'Te he hecho una copia de la llave.'],
      ['Conejo', '¿Dónde la has dejado?'],
      ['Baya', 'Debajo del felpudo.'],
      ['Conejo', 'Ahí ya he mirado.'],
      ['Baya', '¿En el de dentro?']
    ],
    '1-6': [
      ['Gota', '¿Ha pasado ya el tronco de las seis?'],
      ['Conejo', 'Se ha hundido.'],
      ['Gota', 'Estupendo. Va en hora.']
    ],
    '1-7': [
      ['Tilo', '¿Declaro la excavadora como vehículo?'],
      ['Conejo', 'No es mía. Me ha seguido hasta aquí.'],
      ['Tilo', 'Vale. Animal de compañía.']
    ],
    '1-8': [
      ['Lino', 'Le cosí una etiqueta dentro del casco.'],
      ['Conejo', '¿Qué pone?'],
      ['Lino', '«Retirar el yunque antes de usar».']
    ],
    '1-S': [
      ['Sello', 'Me he mandado una carta.'],
      ['Conejo', '¿Para qué?'],
      ['Sello', 'Para ver mundo.'],
      ['Conejo', 'Pero el que viaja es el sobre.'],
      ['Sello', '¿Y dónde crees que iba yo?']
    ]
  },
  snail: {
    '1-1': 'Firma con la otra ceja.',
    '1-2': 'Voy subiendo. Guarda sitio.',
    '1-3': 'Al bajo se va por arriba.',
    '1-4': 'Esta caja ronca como tú.',
    '1-5': '¿Otra vez tú? ¿O soy yo?',
    '1-6': 'Correo fluvial. Sin querer.',
    '1-7': '¿Eso es el correo urgente?',
    '1-8': 'Que firme la grúa.',
    '1-S': 'Este sobre respira.'
  }
};
